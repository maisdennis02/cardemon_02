import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { buildPlans, type PlanRow, type StripePlan } from "@/lib/plans";

const NOW = new Date();
const DAY = 86_400_000;
const future = new Date(NOW.getTime() + 200 * DAY);
const past = new Date(NOW.getTime() - 10 * DAY);

const row = (patch: Partial<PlanRow>): PlanRow => ({
  email: "someone@example.com",
  proExpiresAt: future,
  billingCycle: "ANNUAL",
  billingSubscriptionId: "sub_1",
  billingCancelAtPeriodEnd: false,
  restaurants: ["r1"],
  ...patch,
});

const sub = (patch: Partial<StripePlan>): StripePlan => ({
  id: "sub_1",
  status: "active",
  startedAt: new Date("2026-11-20T15:00:00Z"),
  currency: "brl",
  lastInvoiceTotal: 34800,
  lastInvoicePaid: 34800,
  lastInvoiceAt: new Date("2026-11-20T15:00:00Z"),
  ...patch,
});

afterEach(() => vi.unstubAllEnvs());

describe("buildPlans", () => {
  it("counts a subscription that charged as paying, with when it started", () => {
    const plans = buildPlans([row({})], [sub({})], NOW);
    expect(plans.accounts[0]).toMatchObject({
      restaurants: ["r1"],
      active: true,
      kind: "subscription",
      cycle: "ANNUAL",
      paying: true,
      startedAt: "2026-11-20T15:00:00.000Z",
      currency: "brl",
      lastInvoicePaid: 34800,
    });
    expect(plans.totals).toMatchObject({ pro: 1, paying: 1, subscribedAtZero: 0, courtesy: 0 });
  });

  it("does not call a 100%-off coupon a paying customer", () => {
    const plans = buildPlans([row({})], [sub({ lastInvoiceTotal: 0, lastInvoicePaid: 0 })], NOW);
    expect(plans.accounts[0].paying).toBe(false);
    expect(plans.totals).toMatchObject({ pro: 1, paying: 0, subscribedAtZero: 1 });
  });

  it("reads Pro without a subscription as a courtesy", () => {
    const plans = buildPlans([row({ billingSubscriptionId: null, billingCycle: null })], [], NOW);
    expect(plans.accounts[0]).toMatchObject({ kind: "courtesy", paying: false, startedAt: null });
    expect(plans.totals).toMatchObject({ pro: 1, paying: 0, courtesy: 1 });
  });

  it("says it does not know, instead of 'not paying', when Stripe did not answer", () => {
    const plans = buildPlans([row({})], null, NOW);
    expect(plans.stripeRead).toBe(false);
    expect(plans.accounts[0]).toMatchObject({ active: true, paying: null });
    expect(plans.totals).toMatchObject({ pro: 1, paying: 0, subscribedAtZero: 0 });
  });

  it("flags a paying customer who canceled, and lists a Pro that ended", () => {
    const plans = buildPlans(
      [
        row({ billingCancelAtPeriodEnd: true }),
        row({ email: "gone@example.com", proExpiresAt: past, billingSubscriptionId: null, restaurants: ["old"] }),
      ],
      [sub({})],
      NOW,
    );
    expect(plans.totals).toMatchObject({ pro: 1, paying: 1, payingEnding: 1, ended: 1 });
    expect(plans.accounts.map((a) => a.active)).toEqual([true, false]);
  });

  it("puts paying first, the newest subscription on top", () => {
    const plans = buildPlans(
      [
        row({ email: "a@example.com", billingSubscriptionId: null, restaurants: ["cortesia"] }),
        row({ email: "b@example.com", billingSubscriptionId: "sub_old", restaurants: ["antigo"] }),
        row({ email: "c@example.com", billingSubscriptionId: "sub_new", restaurants: ["novo"] }),
        row({ email: "d@example.com", billingSubscriptionId: "sub_zero", restaurants: ["cupom"] }),
      ],
      [
        sub({ id: "sub_old", startedAt: new Date("2026-05-20T12:00:00Z") }),
        sub({ id: "sub_new", startedAt: new Date("2026-11-25T12:00:00Z") }),
        sub({ id: "sub_zero", lastInvoicePaid: 0, lastInvoiceTotal: 0 }),
      ],
      NOW,
    );
    expect(plans.accounts.map((a) => a.restaurants[0])).toEqual(["novo", "antigo", "cupom", "cortesia"]);
  });

  it("lists the owner's test account but keeps it out of the totals, and masks e-mails", () => {
    vi.stubEnv("ADMIN_EMAIL", "owner@example.com");
    const plans = buildPlans(
      [row({ email: "Owner@example.com" }), row({ email: "maria.silva@gmail.com", billingSubscriptionId: "sub_2" })],
      [sub({}), sub({ id: "sub_2" })],
      NOW,
    );
    expect(plans.totals).toMatchObject({ pro: 1, paying: 1, testAccounts: 1 });
    expect(plans.accounts.map((a) => a.owner).sort()).toEqual(["Own***@example.com", "mar***@gmail.com"]);
  });
});
