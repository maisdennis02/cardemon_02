import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { deletionRecords, retentionCutoff, RETENTION_DAYS } from "@/lib/account-deletions";

const CREATED = new Date("2026-11-20T12:00:00Z");
const menu = (items: number) => ({
  v: 1,
  sections: [{ id: "s1", title: null, items: Array.from({ length: items }, (_, i) => ({ id: `i${i}`, name: `x${i}`, priceCents: 100 })) }],
});

describe("deletionRecords", () => {
  it("keeps the address and how much the menu was used, nothing that names the owner", () => {
    const [r] = deletionRecords({ createdAt: CREATED, proExpiresAt: null }, [
      { slug: "restaurante-do-luiz", menuMode: "built", menuPublished: menu(12), images: 0, views: 37 },
    ]);
    expect(r).toEqual({
      slug: "restaurante-do-luiz",
      accountCreatedAt: CREATED,
      published: true,
      items: 12,
      images: 0,
      views: 37,
      wasPro: false,
    });
  });

  it("says when the menu was never published", () => {
    const [r] = deletionRecords({ createdAt: CREATED, proExpiresAt: null }, [
      { slug: "vazio", menuMode: "built", menuPublished: null, images: 0, views: 0 },
    ]);
    expect(r).toMatchObject({ published: false, items: 0 });
  });

  it("marks an account that was on Pro when it left", () => {
    const [r] = deletionRecords({ createdAt: CREATED, proExpiresAt: new Date(Date.now() + 86_400_000) }, [
      { slug: "pro", menuMode: "photos", menuPublished: null, images: 5, views: 3 },
    ]);
    expect(r).toMatchObject({ wasPro: true, published: true, images: 5 });
  });

  it("still records an account that had no restaurant", () => {
    expect(deletionRecords({ createdAt: CREATED, proExpiresAt: null }, [])).toEqual([
      { slug: null, accountCreatedAt: CREATED, published: false, items: 0, images: 0, views: 0, wasPro: false },
    ]);
  });
});

describe("retentionCutoff", () => {
  it("is RETENTION_DAYS before now", () => {
    const now = new Date("2026-11-28T00:00:00Z");
    expect((now.getTime() - retentionCutoff(now).getTime()) / 86_400_000).toBe(RETENTION_DAYS);
  });
});
