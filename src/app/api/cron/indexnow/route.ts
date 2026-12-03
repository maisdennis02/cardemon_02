import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { submitIndexNow } from "@/lib/indexnow";
import { siteUrl } from "@/lib/site";

// GET /api/cron/indexnow
// Runs once a day (vercel.json → crons). Reads our own sitemap and tells
// IndexNow (Bing and the engines that share its feed) which pages changed in
// the last two days — see lib/indexnow.ts.
//
// Cost note: no direct database access. It fetches /sitemap.xml, which is
// cached for an hour, so at most it triggers the one sitemap query a crawler
// would have triggered anyway.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "cron-not-configured" }, { status: 500 });
  }
  // Vercel sends `Authorization: Bearer <CRON_SECRET>` on scheduled runs.
  const auth = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const authorized =
    auth.length === expected.length &&
    timingSafeEqual(Buffer.from(auth), Buffer.from(expected));
  if (!authorized) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Only production has pages worth announcing; a preview would announce
  // URLs of a host it does not serve.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return NextResponse.json({ ok: true, submitted: 0, skipped: "not-production" });
  }

  // submitIndexNow never throws; a failed ping is logged and answered with
  // 200 so it never shows up as a broken cron.
  const result = await submitIndexNow({ origin: siteUrl() });
  if (!result.ok) console.error("[indexnow]", result.error);
  return NextResponse.json(
    result.ok ? { ...result, urls: undefined, count: result.urls.length } : result,
  );
}
