import { prisma } from "@/lib/prisma";
import { isTestEmail, maskEmail } from "@/lib/admin";
import { isPro } from "@/lib/pricing";
import { stripe } from "@/lib/stripe";

/**
 * Who is on Pro, and who of them actually pays.
 *
 * The database alone cannot tell the two apart: a subscription under a
 * 100%-off coupon looks exactly like a paid one (same ids, same
 * proExpiresAt). The money is only in Stripe, so each subscription is read
 * there and the last invoice decides: `paying` means it charged more than zero.
 *
 * Three kinds of Pro:
 *  - subscription that charges      → paying
 *  - subscription that charges zero → a coupon (the first Pro users, tests)
 *  - no subscription at all         → courtesy, granted by hand (concierge)
 *
 * Accounts whose Pro already ended are listed too, so a cancellation shows up
 * in the next read instead of silently leaving the list.
 */

/** What Stripe says about one subscription; amounts in the currency's cents. */
export type StripePlan = {
  id: string;
  status: string;
  startedAt: Date;
  currency: string | null;
  lastInvoiceTotal: number | null;
  lastInvoicePaid: number | null;
  lastInvoiceAt: Date | null;
};

export type PlanKind = "subscription" | "courtesy";

export type PlanAccount = {
  owner: string;
  restaurants: string[];
  /** Pro right now (now < proExpiresAt). */
  active: boolean;
  kind: PlanKind;
  cycle: "MONTHLY" | "ANNUAL" | null;
  proExpiresAt: string;
  /** Customer canceled: Pro ends at proExpiresAt instead of renewing. */
  endsAtPeriodEnd: boolean;
  /** Last invoice charged more than zero. Null when Stripe could not say. */
  paying: boolean | null;
  startedAt: string | null;
  stripeStatus: string | null;
  currency: string | null;
  lastInvoiceTotal: number | null;
  lastInvoicePaid: number | null;
  lastInvoiceAt: string | null;
  /** The owner's own account (admin or FUNNEL_TEST_EMAILS): listed, never counted. */
  test: boolean;
};

export type Plans = {
  asOfUtc: string;
  /** False when Stripe did not answer: `paying` is then null on every account. */
  stripeRead: boolean;
  totals: {
    /** Pro right now, of any kind. */
    pro: number;
    paying: number;
    /** Subscription whose last invoice was zero (coupon). */
    subscribedAtZero: number;
    courtesy: number;
    /** Paying subscriptions set to end at the period's end. */
    payingEnding: number;
    /** Pro that already ended. */
    ended: number;
    testAccounts: number;
  };
  /** Paying first, then the newest subscription first. */
  accounts: PlanAccount[];
};

/** One account as the database gives it. */
export type PlanRow = {
  email: string | null;
  proExpiresAt: Date;
  billingCycle: "MONTHLY" | "ANNUAL" | null;
  billingSubscriptionId: string | null;
  billingCancelAtPeriodEnd: boolean;
  restaurants: string[];
};

// Pure: everything the endpoint reports. `subs` is null when Stripe failed.
export function buildPlans(rows: PlanRow[], subs: StripePlan[] | null, now: Date): Plans {
  const byId = new Map((subs ?? []).map((s) => [s.id, s]));

  const listed = rows.map((r): PlanAccount => {
    const sub = r.billingSubscriptionId ? byId.get(r.billingSubscriptionId) : undefined;
    const kind: PlanKind = r.billingSubscriptionId ? "subscription" : "courtesy";
    return {
      owner: maskEmail(r.email),
      restaurants: r.restaurants,
      active: isPro({ proExpiresAt: r.proExpiresAt }),
      kind,
      cycle: r.billingCycle,
      proExpiresAt: r.proExpiresAt.toISOString(),
      endsAtPeriodEnd: r.billingCancelAtPeriodEnd,
      // A courtesy never pays; a subscription pays only if Stripe says so.
      paying: kind === "courtesy" ? false : sub ? (sub.lastInvoicePaid ?? 0) > 0 : null,
      startedAt: sub?.startedAt.toISOString() ?? null,
      stripeStatus: sub?.status ?? null,
      currency: sub?.currency ?? null,
      lastInvoiceTotal: sub?.lastInvoiceTotal ?? null,
      lastInvoicePaid: sub?.lastInvoicePaid ?? null,
      lastInvoiceAt: sub?.lastInvoiceAt?.toISOString() ?? null,
      test: isTestEmail(r.email),
    };
  });

  const rank = (a: PlanAccount) => (a.active ? (a.paying ? 0 : a.kind === "subscription" ? 1 : 2) : 3);
  const accounts = [...listed].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (b.startedAt ?? "").localeCompare(a.startedAt ?? "") ||
      b.proExpiresAt.localeCompare(a.proExpiresAt),
  );
  const counted = accounts.filter((a) => !a.test);
  const active = counted.filter((a) => a.active);

  return {
    asOfUtc: now.toISOString(),
    stripeRead: subs !== null,
    totals: {
      pro: active.length,
      paying: active.filter((a) => a.paying).length,
      subscribedAtZero: active.filter((a) => a.kind === "subscription" && a.paying === false).length,
      courtesy: active.filter((a) => a.kind === "courtesy").length,
      payingEnding: active.filter((a) => a.paying && a.endsAtPeriodEnd).length,
      ended: counted.length - active.length,
      testAccounts: accounts.length - counted.length,
    },
    accounts,
  };
}

const toDate = (seconds: number) => new Date(seconds * 1000);

// One Stripe call: every subscription of the account with its last invoice.
// A hundred is far above what exists; a subscription beyond it reads as
// "Stripe could not say" (paying: null), never as "not paying".
async function loadStripePlans(): Promise<StripePlan[]> {
  const page = await stripe().subscriptions.list({
    status: "all",
    limit: 100,
    expand: ["data.latest_invoice"],
  });
  return page.data.map((s) => {
    const invoice = typeof s.latest_invoice === "object" ? s.latest_invoice : null;
    return {
      id: s.id,
      status: s.status,
      startedAt: toDate(s.start_date),
      currency: invoice?.currency ?? s.currency ?? null,
      lastInvoiceTotal: invoice?.total ?? null,
      lastInvoicePaid: invoice?.amount_paid ?? null,
      lastInvoiceAt: invoice ? toDate(invoice.created) : null,
    };
  });
}

export async function loadPlans(): Promise<Plans> {
  const found = await prisma.user.findMany({
    where: { proExpiresAt: { not: null } },
    select: {
      email: true,
      proExpiresAt: true,
      billingCycle: true,
      billingSubscriptionId: true,
      billingCancelAtPeriodEnd: true,
      restaurants: { select: { slug: true } },
    },
  });

  // Stripe down must not hide who is on Pro: report the database half and say
  // that the money half is missing.
  let subs: StripePlan[] | null = null;
  try {
    subs = await loadStripePlans();
  } catch (err) {
    console.error("[admin/plans] stripe read failed:", err);
  }

  const rows: PlanRow[] = found.flatMap((u) =>
    u.proExpiresAt
      ? [
          {
            email: u.email,
            proExpiresAt: u.proExpiresAt,
            billingCycle: u.billingCycle,
            billingSubscriptionId: u.billingSubscriptionId,
            billingCancelAtPeriodEnd: u.billingCancelAtPeriodEnd,
            restaurants: u.restaurants.map((r) => r.slug),
          },
        ]
      : [],
  );

  return buildPlans(rows, subs, new Date());
}
