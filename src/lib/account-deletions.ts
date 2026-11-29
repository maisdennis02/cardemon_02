import { prisma } from "@/lib/prisma";
import { isPro } from "@/lib/pricing";
import { isPublished, publishedItemCount } from "@/lib/menu";

/**
 * What is left when an owner deletes their account: one line per restaurant
 * saying which menu address went away, when, and how much it had been used.
 *
 * Without it a deleted menu is indistinguishable from one that never existed:
 * the address just answers 404 and no admin read mentions it.
 *
 * Deliberately no e-mail, no restaurant name, nothing of the menu itself: the
 * owner asked for the account to be removed, and the privacy page promises
 * that. The address is the only identifier kept, and rows older than
 * RETENTION_DAYS are dropped the next time anyone deletes an account.
 */

export const RETENTION_DAYS = 180;

const DAY_MS = 24 * 60 * 60 * 1000;

export type DeletionRecord = {
  /** Null when the account had no restaurant yet. */
  slug: string | null;
  accountCreatedAt: Date;
  published: boolean;
  items: number;
  images: number;
  views: number;
  wasPro: boolean;
};

export type DeletedRestaurantInput = {
  slug: string;
  menuMode: string;
  menuPublished: unknown;
  images: number;
  views: number;
};

// Pure: the rows to write for one account about to be deleted.
export function deletionRecords(
  user: { createdAt: Date; proExpiresAt: Date | null },
  restaurants: DeletedRestaurantInput[],
): DeletionRecord[] {
  const wasPro = isPro({ proExpiresAt: user.proExpiresAt });
  if (restaurants.length === 0) {
    return [{ slug: null, accountCreatedAt: user.createdAt, published: false, items: 0, images: 0, views: 0, wasPro }];
  }
  return restaurants.map((r) => {
    const items = publishedItemCount(r.menuPublished);
    return {
      slug: r.slug,
      accountCreatedAt: user.createdAt,
      published: isPublished({ menuMode: r.menuMode, imageCount: r.images, publishedItemCount: items }),
      items,
      images: r.images,
      views: r.views,
      wasPro,
    };
  });
}

export function retentionCutoff(now: Date): Date {
  return new Date(now.getTime() - RETENTION_DAYS * DAY_MS);
}

/**
 * Writes the records for a user about to be deleted. Never throws: erasing the
 * account is the owner's right and must not depend on our bookkeeping (or on
 * this table existing yet in the database).
 */
export async function recordAccountDeletion(userId: string): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        createdAt: true,
        proExpiresAt: true,
        restaurants: {
          select: {
            slug: true,
            menuMode: true,
            menuPublished: true,
            _count: { select: { images: true, views: { where: { kind: "view" } } } },
          },
        },
      },
    });
    if (!user) return;

    const records = deletionRecords(
      user,
      user.restaurants.map((r) => ({
        slug: r.slug,
        menuMode: r.menuMode,
        menuPublished: r.menuPublished,
        images: r._count.images,
        views: r._count.views,
      })),
    );
    await prisma.accountDeletion.createMany({ data: records });
    await prisma.accountDeletion.deleteMany({ where: { deletedAt: { lt: retentionCutoff(new Date()) } } });
  } catch (err) {
    console.error("[deleteAccount] deletion record failed:", err);
  }
}

export type DeletedAccount = {
  slug: string | null;
  deletedAt: string;
  accountCreatedAt: string;
  published: boolean;
  items: number;
  images: number;
  views: number;
  wasPro: boolean;
};

/** Accounts deleted since `from`, newest first. Empty when the table is not there yet. */
export async function loadDeletedAccounts(from: Date): Promise<DeletedAccount[]> {
  try {
    const rows = await prisma.accountDeletion.findMany({
      where: { deletedAt: { gte: from } },
      orderBy: { deletedAt: "desc" },
    });
    return rows.map((r) => ({
      slug: r.slug,
      deletedAt: r.deletedAt.toISOString(),
      accountCreatedAt: r.accountCreatedAt.toISOString(),
      published: r.published,
      items: r.items,
      images: r.images,
      views: r.views,
      wasPro: r.wasPro,
    }));
  } catch (err) {
    console.error("[admin/usage] deleted accounts read failed:", err);
    return [];
  }
}
