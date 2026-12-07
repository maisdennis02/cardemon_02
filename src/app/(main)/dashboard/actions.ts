"use server";

import { revalidatePath } from "next/cache";
import { revalidateMenu } from "@/lib/menu-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { del } from "@vercel/blob";
import { track } from "@vercel/analytics/server";
import { signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { pickSlug, slugify } from "@/lib/slug";
import { isReservedSlug } from "@/lib/example-menus";
import { COUNTRY_FOR_LOCALE, format } from "@/i18n/config";
import { getLocale } from "@/i18n";
import {
  DELIVERY_APP_IDS,
  DELIVERY_APPS,
  COUNTRY_APPS,
  SUPPORTED_COUNTRIES,
  isSupportedCountry,
  type DeliveryAppId,
  type DeliveryUrlColumn,
} from "@/lib/delivery-apps";
import { FREE_IMAGE_LIMIT, PRO_IMAGE_LIMIT, imageLimitFor, isPro } from "@/lib/pricing";
import { MenuSchema, publishedItemCount, readMenuTheme } from "@/lib/menu";
import { ADDRESS_MAX, HOURS_MAX, cleanInfoText } from "@/lib/restaurant-info";
import { photoUrls } from "@/lib/menu-photos";
import { recordAccountDeletion } from "@/lib/account-deletions";
import { normalizeWhatsapp } from "@/lib/whatsapp";
import { parseFeedbackMessage } from "@/lib/feedback";
import { FEEDBACK_MAX_LENGTH } from "@/lib/feedback-limits";
import { sendFeedbackEmail } from "@/lib/email";
import { ORIGIN_PREFIX, ORIGIN_SKIPPED, cameFromChatgpt, originAnswerMessage } from "@/lib/origin-question";
import { dashT, requireOwnedRestaurant, requireUserId } from "./guards";

async function requireOwnedImage(userId: string, imageId: string) {
  const img = await prisma.menuImage.findFirst({
    where: { id: imageId, restaurant: { ownerId: userId } },
    include: { restaurant: { select: { slug: true } } },
  });
  if (!img) {
    const t = await dashT();
    throw new Error(t.errors.imageNotFound);
  }
  return img;
}

const cuid = z.string().cuid();
const blobUrl = z
  .string()
  .regex(/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i);

const deliveryUrlSchemas = DELIVERY_APP_IDS.reduce(
  (acc, id) => {
    acc[DELIVERY_APPS[id].column] = z
      .string()
      .regex(DELIVERY_APPS[id].urlPattern)
      .optional()
      .or(z.literal(""));
    return acc;
  },
  {} as Record<DeliveryUrlColumn, z.ZodOptional<z.ZodString> | z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<"">]>>,
);

const restaurantSchema = z
  .object({
    name: z.string().min(1).max(120),
    slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/),
    description: z.string().max(500).optional(),
    address: z.string().max(ADDRESS_MAX).nullable(),
    hours: z.string().max(HOURS_MAX).nullable(),
    whatsappNumber: z
      .string()
      .regex(/^\d{8,15}$/)
      .optional()
      .or(z.literal("")),
    instagramUrl: z
      .string()
      .regex(/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]{1,30}\/?$/i)
      .optional()
      .or(z.literal("")),
    country: z.enum(SUPPORTED_COUNTRIES).optional().or(z.literal("")),
    ...deliveryUrlSchemas,
  })
  .superRefine((data, ctx) => {
    const country = data.country;
    const allowed = country && isSupportedCountry(country) ? COUNTRY_APPS[country] : null;
    for (const id of DELIVERY_APP_IDS) {
      const column = DELIVERY_APPS[id].column;
      const value = data[column];
      if (!value) continue;
      if (!allowed || !allowed.includes(id)) {
        ctx.addIssue({
          code: "custom",
          path: [column],
          message: "country-mismatch",
        });
      }
    }
  });

const recordMenuImagesSchema = z.object({
  restaurantId: cuid,
  urls: z.array(blobUrl).min(1).max(50),
  switchToPhotos: z.boolean().optional(),
});

const deleteMenuImageSchema = z.object({ id: cuid });

const reorderMenuImagesSchema = z.object({
  restaurantId: cuid,
  orderedIds: z.array(cuid).min(1).max(200),
});

// whatsappNumber: the stored (normalized) number after a settings save, so the
// form shows what diners' orders will actually be sent to.
export type ActionState = { error?: string; ok?: boolean; skipped?: boolean; whatsappNumber?: string | null };

const URL_COLUMN_TO_APP_ID: Record<DeliveryUrlColumn, DeliveryAppId> = DELIVERY_APP_IDS.reduce(
  (acc, id) => {
    acc[DELIVERY_APPS[id].column] = id;
    return acc;
  },
  {} as Record<DeliveryUrlColumn, DeliveryAppId>,
);

function restaurantParseError(
  error: z.ZodError,
  t: Awaited<ReturnType<typeof dashT>>,
): string {
  const issue = error.issues[0];
  const path0 = issue?.path[0];
  if (path0 === "whatsappNumber") return t.errors.whatsappFormat;
  if (path0 === "instagramUrl") return t.errors.instagramFormat;
  if (path0 === "country") return t.errors.countryInvalid;
  if (typeof path0 === "string" && path0 in URL_COLUMN_TO_APP_ID) {
    const appId = URL_COLUMN_TO_APP_ID[path0 as DeliveryUrlColumn];
    const appName = DELIVERY_APPS[appId].displayName;
    const template =
      issue?.message === "country-mismatch"
        ? t.errors.deliveryUrlCountryMismatch
        : t.errors.deliveryUrlFormat;
    return format(template, { appName });
  }
  return t.errors.invalidInput;
}

const CreateRestaurantSchema = z.object({ name: z.string().trim().min(1).max(120) });

export async function createRestaurant(_p: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();
  const parsed = CreateRestaurantSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: t.errors.invalidInput };

  // Idempotent: a double submit (or a stale tab) just opens the builder.
  const existing = await prisma.restaurant.findFirst({ where: { ownerId: userId } });
  if (existing) redirect("/dashboard/cardapio");

  const country = COUNTRY_FOR_LOCALE[await getLocale()];
  const isTaken = async (s: string) =>
    !!(await prisma.restaurant.findUnique({ where: { slug: s }, select: { id: true } }));

  // The address is picked from the name; a concurrent create can still win the
  // slug between the check and the insert (P2002), so retry once.
  let slug = "";
  let created = false;
  for (let attempt = 0; attempt < 2 && !created; attempt++) {
    slug = await pickSlug(parsed.data.name, isTaken);
    try {
      await prisma.restaurant.create({
        data: { ownerId: userId, name: parsed.data.name, slug, country },
      });
      created = true;
    } catch (err) {
      const isUniqueViolation =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!isUniqueViolation) throw err;
    }
  }
  if (!created) return { error: t.errors.invalidInput };

  track("restaurant_created").catch(() => {});
  revalidatePath("/dashboard");
  // A scan before creation may have cached the 404 for this slug.
  revalidateMenu(slug);
  redirect("/dashboard/cardapio");
}

export async function saveWhatsappNumber(_p: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();
  const restaurantId = String(formData.get("restaurantId") ?? "");
  const restaurant = await requireOwnedRestaurant(userId, restaurantId);

  // The home step asks for the number "com DDD"; the country supplies the
  // calling code wa.me needs. Older restaurants without a stored country fall
  // back to the one the UI language implies, as createRestaurant does.
  const whatsappNumber = normalizeWhatsapp(
    String(formData.get("whatsappNumber") ?? ""),
    restaurant.country ?? COUNTRY_FOR_LOCALE[await getLocale()],
  );
  if (!whatsappNumber) return { error: t.errors.whatsappFormat };

  await prisma.restaurant.update({ where: { id: restaurant.id }, data: { whatsappNumber } });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ajustes");
  revalidateMenu(restaurant.slug);
  return { ok: true };
}

export async function updateRestaurant(_p: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();
  const id = String(formData.get("id") ?? "");
  const existing = await requireOwnedRestaurant(userId, id);

  const deliveryInput: Partial<Record<DeliveryUrlColumn, string | undefined>> = {};
  for (const appId of DELIVERY_APP_IDS) {
    const column = DELIVERY_APPS[appId].column;
    if (formData.has(column)) {
      deliveryInput[column] = (formData.get(column) as string) || undefined;
    }
  }

  // Dictated numbers ("11 91234-5678") are reduced to digits and given the
  // calling code of the country being saved (or the stored one); the field is
  // optional, so only a non-empty one has to pass.
  const rawWhatsapp = String(formData.get("whatsappNumber") ?? "").trim();
  const country = String(formData.get("country") ?? "") || existing.country;
  const whatsappNumber = rawWhatsapp ? normalizeWhatsapp(rawWhatsapp, country) : undefined;
  if (whatsappNumber === null) return { error: t.errors.whatsappFormat };

  const parsed = restaurantSchema.safeParse({
    name: formData.get("name"),
    slug: slugify(String(formData.get("slug") ?? "")),
    description: formData.get("description") || undefined,
    address: cleanInfoText(formData.get("address") as string | null, ADDRESS_MAX),
    hours: cleanInfoText(formData.get("hours") as string | null, HOURS_MAX),
    whatsappNumber,
    instagramUrl: formData.get("instagramUrl") || undefined,
    country: formData.get("country") || undefined,
    ...deliveryInput,
  });
  if (!parsed.success) return { error: restaurantParseError(parsed.error, t) };

  if (isReservedSlug(parsed.data.slug)) return { error: t.errors.slugTaken };

  const slugTaken = await prisma.restaurant.findFirst({
    where: { slug: parsed.data.slug, NOT: { id } },
  });
  if (slugTaken) return { error: t.errors.slugTaken };

  const deliveryUpdates: Partial<Record<DeliveryUrlColumn, string | null>> = {};
  for (const appId of DELIVERY_APP_IDS) {
    const column = DELIVERY_APPS[appId].column;
    if (formData.has(column)) {
      deliveryUpdates[column] = parsed.data[column] || null;
    }
  }

  await prisma.restaurant.update({
    where: { id },
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description,
      address: parsed.data.address,
      hours: parsed.data.hours,
      whatsappNumber: parsed.data.whatsappNumber || null,
      instagramUrl: parsed.data.instagramUrl || null,
      country: parsed.data.country || null,
      ...deliveryUpdates,
    },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ajustes");
  revalidateMenu(parsed.data.slug);
  if (existing.slug !== parsed.data.slug) revalidateMenu(existing.slug);
  return { ok: true, whatsappNumber: parsed.data.whatsappNumber || null };
}

// switchToPhotos: the owner of a text menu chose "Usar fotos em vez disso" with
// no photos yet; their first upload is what flips the public page to photos.
export async function recordMenuImages(input: {
  restaurantId: string;
  urls: string[];
  switchToPhotos?: boolean;
}): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();
  const parsed = recordMenuImagesSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    if (issue?.path[0] === "urls") return { error: t.errors.blobUrlInvalid };
    return { error: t.errors.invalidInput };
  }

  const { restaurantId, urls, switchToPhotos } = parsed.data;
  const restaurant = await requireOwnedRestaurant(userId, restaurantId);

  const [existingCount, user] = await Promise.all([
    prisma.menuImage.count({ where: { restaurantId } }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { proExpiresAt: true },
    }),
  ]);

  const limit = imageLimitFor(user);
  if (existingCount + urls.length > limit) {
    return {
      error: isPro(user)
        ? format(t.errors.imageLimitPro, { limit: PRO_IMAGE_LIMIT })
        : format(t.errors.imageLimitFree, {
            limit: FREE_IMAGE_LIMIT,
            pro: PRO_IMAGE_LIMIT,
          }),
    };
  }

  const createImages = prisma.menuImage.createMany({
    data: urls.map((url, i) => ({
      restaurantId,
      url,
      sortOrder: existingCount + i,
    })),
  });
  if (switchToPhotos && existingCount === 0) {
    await prisma.$transaction([
      createImages,
      prisma.restaurant.update({ where: { id: restaurantId }, data: { menuMode: "photos" } }),
    ]);
  } else {
    await createImages;
  }
  if (existingCount === 0 && urls.length > 0) {
    track("menu_first_upload").catch(() => {});
  }
  track("menu_image_uploaded", { count: urls.length }).catch(() => {});

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/fotos");
  revalidateMenu(restaurant.slug);
  return {};
}

export async function deleteMenuImage(formData: FormData) {
  const userId = await requireUserId();
  const t = await dashT();
  const parsed = deleteMenuImageSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) throw new Error(t.errors.invalidImageId);
  const { id } = parsed.data;
  const image = await requireOwnedImage(userId, id);
  await del(image.url).catch(() => {});
  await prisma.menuImage.delete({ where: { id } });

  // Resequence remaining sortOrders so they stay 0..n-1.
  const remaining = await prisma.menuImage.findMany({
    where: { restaurantId: image.restaurantId },
    orderBy: { sortOrder: "asc" },
  });
  await Promise.all(
    remaining.map((img, i) =>
      img.sortOrder === i ? null : prisma.menuImage.update({ where: { id: img.id }, data: { sortOrder: i } }),
    ),
  );

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/fotos");
  revalidateMenu(image.restaurant.slug);
}

export async function reorderMenuImages(formData: FormData) {
  const userId = await requireUserId();
  const t = await dashT();
  const parsed = reorderMenuImagesSchema.safeParse({
    restaurantId: formData.get("restaurantId"),
    orderedIds: String(formData.get("orderedIds") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  });
  if (!parsed.success) throw new Error(t.errors.reorderInvalid);
  const { restaurantId, orderedIds } = parsed.data;
  const restaurant = await requireOwnedRestaurant(userId, restaurantId);

  // Verify all IDs belong to this restaurant.
  const owned = await prisma.menuImage.findMany({
    where: { id: { in: orderedIds }, restaurantId },
    select: { id: true },
  });
  if (owned.length !== orderedIds.length) throw new Error(t.errors.reorderMismatch);

  await prisma.$transaction(
    orderedIds.map((id, i) => prisma.menuImage.update({ where: { id }, data: { sortOrder: i } })),
  );

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/fotos");
  revalidateMenu(restaurant.slug);
}

// LGPD Art. 18 self-service erasure: removes the user, their restaurants,
// images, view stats (DB cascade), the image blobs, and de-caches the public
// menu pages. Stripe keeps its own billing records; an active subscription is
// NOT auto-canceled here — the danger-zone copy tells the user to cancel it
// first via the billing portal.
export async function deleteAccount(): Promise<void> {
  const userId = await requireUserId();
  const restaurants = await prisma.restaurant.findMany({
    where: { ownerId: userId },
    select: { slug: true, menuTheme: true, menuDraft: true, menuPublished: true, images: { select: { url: true } } },
  });

  // Blobs before rows: once user.delete cascades, no record of the URLs
  // survives to retry from. A failed blob delete is logged with its URL so it
  // can be cleaned up by hand instead of orphaning silently.
  for (const r of restaurants) {
    const logoUrl = readMenuTheme(r.menuTheme).logoUrl;
    // Draft and published share most photos: each URL once.
    const photos = new Set([r.menuDraft, r.menuPublished].flatMap((raw) => photoUrls(MenuSchema.safeParse(raw).data ?? null)));
    for (const url of [...r.images.map((img) => img.url), ...(logoUrl ? [logoUrl] : []), ...photos]) {
      await del(url).catch((err) =>
        console.error("[deleteAccount] blob delete failed:", url, err),
      );
    }
  }

  // Which address went away and how used it was; never blocks the deletion.
  await recordAccountDeletion(userId);
  await prisma.user.delete({ where: { id: userId } });
  track("account_deleted").catch(() => {});

  // The public menu page is ISR-cached; without this the deleted menu keeps
  // serving until its next revalidation.
  for (const r of restaurants) revalidateMenu(r.slug);

  await signOut({ redirectTo: "/" });
}

// ---------------------------------------------------------------------------
// Change password (logged-in user, verified with the current password)
// ---------------------------------------------------------------------------

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
  confirmPassword: z.string().min(1),
});

// Same in-memory brake as the login form, keyed by user id: a hijacked session
// gets 5 guesses at the current password per 15 minutes, not unlimited.
// Per-process, so cold starts reset it — see the note in (auth)/actions.ts.
const CHANGE_WINDOW_MS = 15 * 60_000;
const CHANGE_MAX_FAILURES = 5;
const changeFailures = new Map<string, { count: number; firstAt: number }>();

function changeLocked(userId: string): boolean {
  const entry = changeFailures.get(userId);
  if (!entry) return false;
  if (Date.now() - entry.firstAt > CHANGE_WINDOW_MS) {
    changeFailures.delete(userId);
    return false;
  }
  return entry.count >= CHANGE_MAX_FAILURES;
}

function recordChangeFailure(userId: string): void {
  const now = Date.now();
  const entry = changeFailures.get(userId);
  if (!entry || now - entry.firstAt > CHANGE_WINDOW_MS) {
    changeFailures.set(userId, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
  console.warn(`[changePassword] wrong current password for user ${userId}`);
}

export async function changePassword(_p: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    if (issue?.code === "too_small" && issue.path[0] === "newPassword") {
      return { error: t.errors.passwordTooShort };
    }
    return { error: t.errors.invalidInput };
  }
  const { currentPassword, newPassword, confirmPassword } = parsed.data;

  if (newPassword !== confirmPassword) return { error: t.errors.passwordMismatch };
  if (newPassword === currentPassword) return { error: t.errors.passwordSameAsCurrent };
  if (changeLocked(userId)) return { error: t.errors.tooManyAttempts };

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  const ok = !!user?.passwordHash && (await bcrypt.compare(currentPassword, user.passwordHash));
  if (!ok) {
    recordChangeFailure(userId);
    return { error: t.errors.currentPasswordWrong };
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  changeFailures.delete(userId);
  track("password_changed").catch(() => {});

  return { ok: true };
}

/**
 * "Sugestões e dúvidas": store the message (the owner's reviews read it from
 * /api/admin/feedback) and e-mail it to us. The e-mail is best effort — the
 * row is the record, so a provider hiccup must not turn into "não conseguimos
 * enviar" for the restaurant.
 */
export async function sendFeedback(_p: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();

  const parsed = parseFeedbackMessage(formData.get("message"));
  if (!parsed.ok) {
    return {
      error:
        parsed.error === "too_long"
          ? format(t.feedback.errorTooLong, { max: FEEDBACK_MAX_LENGTH })
          : t.feedback.errorEmpty,
    };
  }

  const locale = await getLocale();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      restaurants: {
        take: 1,
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, slug: true, menuMode: true, whatsappNumber: true, menuPublished: true },
      },
    },
  });
  if (!user) return { error: t.feedback.errorGeneric };
  const r = user.restaurants[0] ?? null;

  await prisma.feedback.create({
    data: { userId, restaurantId: r?.id ?? null, message: parsed.message, locale },
  });
  track("feedback_sent").catch(() => {});

  const sent = await sendFeedbackEmail({
    message: parsed.message,
    fromEmail: user.email ?? "",
    locale,
    restaurant: r
      ? {
          name: r.name,
          slug: r.slug,
          menuMode: r.menuMode,
          items: publishedItemCount(r.menuPublished),
          hasWhatsapp: !!r.whatsappNumber,
        }
      : null,
  }).catch((err: unknown) => {
    console.error("[feedback] e-mail failed:", err);
    return false;
  });
  if (!sent) console.error("[feedback] e-mail not sent; message stored for the admin review");

  return { ok: true };
}

/**
 * "O que você perguntou ao ChatGPT?" — the one-time question for accounts that
 * arrived from ChatGPT (src/lib/origin-question.ts). An answer and "Agora não"
 * both leave a Feedback row, already marked answered, so the card never comes
 * back. Only an answer is e-mailed.
 */
export async function answerOriginQuestion(_p: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId();
  const t = await dashT();
  const skipped = formData.get("intent") === "skip";

  const parsed = skipped ? null : parseFeedbackMessage(formData.get("message"));
  if (parsed && !parsed.ok) {
    return {
      error:
        parsed.error === "too_long"
          ? format(t.feedback.errorTooLong, { max: FEEDBACK_MAX_LENGTH })
          : t.originQuestion.errorEmpty,
    };
  }

  const locale = await getLocale();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      acquisition: true,
      restaurants: {
        take: 1,
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, slug: true, menuMode: true, whatsappNumber: true, menuPublished: true },
      },
    },
  });
  if (!user || !cameFromChatgpt(user.acquisition)) return { error: t.feedback.errorGeneric };
  const r = user.restaurants[0] ?? null;

  // A second tab or a double tap: the first row already retired the card.
  const already = await prisma.feedback.findFirst({
    where: { userId, message: { startsWith: ORIGIN_PREFIX } },
    select: { id: true },
  });
  if (already) return { ok: true, skipped };

  const message = parsed && parsed.ok ? originAnswerMessage(parsed.message) : ORIGIN_SKIPPED;
  await prisma.feedback.create({
    data: { userId, restaurantId: r?.id ?? null, message, locale, answeredAt: new Date() },
  });
  track(skipped ? "origin_question_skipped" : "origin_question_answered").catch(() => {});

  if (!skipped) {
    const sent = await sendFeedbackEmail({
      message,
      fromEmail: user.email ?? "",
      locale,
      restaurant: r
        ? {
            name: r.name,
            slug: r.slug,
            menuMode: r.menuMode,
            items: publishedItemCount(r.menuPublished),
            hasWhatsapp: !!r.whatsappNumber,
          }
        : null,
    }).catch((err: unknown) => {
      console.error("[origin-question] e-mail failed:", err);
      return false;
    });
    if (!sent) console.error("[origin-question] e-mail not sent; answer stored for the admin review");
  }

  return { ok: true, skipped };
}
