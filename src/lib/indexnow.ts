// IndexNow: tells Bing (and the engines that share its feed) that a page
// changed, instead of waiting for the next crawl. ChatGPT's web search reads
// Bing's index, and without this it was quoting pages one to two months old.
//
// The key is public by design: the protocol proves ownership by finding the
// same value at https://<host>/<key>.txt (public/<key>.txt in this repo).
//
// This file imports nothing from the app, so scripts/indexnow.ts can run it
// outside Next.

export const INDEXNOW_KEY = "558ab06af739303ced7c3a4bbef04b5c";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
// The protocol accepts up to 10,000 URLs per request.
export const INDEXNOW_MAX_URLS = 10_000;
// The daily run sends what changed in the last two days, so one failed run
// is covered by the next.
export const INDEXNOW_WINDOW_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

export type SitemapEntry = { url: string; lastModified: Date | null };

function decodeXml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

// Reads <url><loc> and <lastmod> out of a sitemap. The hreflang alternates
// are other <url> entries of their own, so they are not read here.
export function parseSitemap(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  for (const block of xml.match(/<url>[\s\S]*?<\/url>/g) ?? []) {
    const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1];
    if (!loc) continue;
    const lastmod = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1];
    const date = lastmod ? new Date(lastmod) : null;
    entries.push({
      url: decodeXml(loc),
      lastModified: date && !Number.isNaN(date.getTime()) ? date : null,
    });
  }
  return entries;
}

// The URLs to submit: only this site's own host, each once, and (unless
// `all`) only the ones modified inside the window. An entry without a date
// is sent only with `all`.
export function selectUrls(
  entries: SitemapEntry[],
  opts: { origin: string; now: Date; all?: boolean; windowDays?: number },
): string[] {
  const host = new URL(opts.origin).host;
  const since = opts.now.getTime() - (opts.windowDays ?? INDEXNOW_WINDOW_DAYS) * DAY_MS;
  const urls = new Set<string>();
  for (const entry of entries) {
    let parsed: URL;
    try {
      parsed = new URL(entry.url);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:" || parsed.host !== host) continue;
    if (!opts.all && (!entry.lastModified || entry.lastModified.getTime() < since)) continue;
    urls.add(parsed.href);
    if (urls.size >= INDEXNOW_MAX_URLS) break;
  }
  return [...urls];
}

export function buildPayload(origin: string, urlList: string[]) {
  const { host } = new URL(origin);
  return {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`,
    urlList,
  };
}

export type IndexNowResult =
  | { ok: true; submitted: number; status: number; urls: string[] }
  | { ok: true; submitted: 0; skipped: "nothing-changed" | "dry-run"; urls: string[] }
  | { ok: false; error: string };

// Reads the site's own sitemap, checks that the key file is live, and posts
// the URLs. Never throws: a search-engine ping must not fail a cron run or a
// deploy, so every failure comes back as { ok: false, error }.
export async function submitIndexNow(opts: {
  origin: string;
  all?: boolean;
  dryRun?: boolean;
  now?: Date;
  fetchImpl?: typeof fetch;
}): Promise<IndexNowResult> {
  const doFetch = opts.fetchImpl ?? fetch;
  try {
    const sitemapRes = await doFetch(`${opts.origin}/sitemap.xml`, { cache: "no-store" });
    if (!sitemapRes.ok) return { ok: false, error: `sitemap-${sitemapRes.status}` };
    const urls = selectUrls(parseSitemap(await sitemapRes.text()), {
      origin: opts.origin,
      now: opts.now ?? new Date(),
      all: opts.all,
    });
    if (urls.length === 0) return { ok: true, submitted: 0, skipped: "nothing-changed", urls };
    if (opts.dryRun) return { ok: true, submitted: 0, skipped: "dry-run", urls };

    // Without the key file in production the engine rejects the whole batch
    // (403), so check first and say why.
    const payload = buildPayload(opts.origin, urls);
    const keyRes = await doFetch(payload.keyLocation, { cache: "no-store" });
    if (!keyRes.ok || (await keyRes.text()).trim() !== INDEXNOW_KEY) {
      return { ok: false, error: "key-file-not-live" };
    }

    const res = await doFetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    // 200 = received, 202 = received, key validation pending.
    if (res.status !== 200 && res.status !== 202) {
      return { ok: false, error: `indexnow-${res.status}` };
    }
    return { ok: true, submitted: urls.length, status: res.status, urls };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
