import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_KEY,
  buildPayload,
  parseSitemap,
  selectUrls,
  submitIndexNow,
} from "./indexnow";

const ORIGIN = "https://menulala.com";
const NOW = new Date("2026-12-03T12:30:00Z");

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url>
<loc>https://menulala.com/pt-BR</loc>
<xhtml:link rel="alternate" hreflang="en" href="https://menulala.com/" />
<lastmod>2026-12-02</lastmod>
</url>
<url><loc>https://menulala.com/pricing</loc><lastmod>2026-10-03</lastmod></url>
<url><loc>https://menulala.com/m/fit-food?a=1&amp;b=2</loc><lastmod>2026-12-03T10:00:00.000Z</lastmod></url>
<url><loc>https://menulala.com/sem-data</loc></url>
<url><loc>https://outro.example/pagina</loc><lastmod>2026-12-03</lastmod></url>
<url><loc>http://menulala.com/inseguro</loc><lastmod>2026-12-03</lastmod></url>
<url><loc>https://menulala.com/pt-BR</loc><lastmod>2026-12-02</lastmod></url>
</urlset>`;

describe("parseSitemap", () => {
  it("reads loc and lastmod, ignoring the hreflang links", () => {
    const entries = parseSitemap(XML);
    expect(entries).toHaveLength(7);
    expect(entries[0]).toEqual({
      url: "https://menulala.com/pt-BR",
      lastModified: new Date("2026-12-02"),
    });
    expect(entries[2].url).toBe("https://menulala.com/m/fit-food?a=1&b=2");
    expect(entries[3].lastModified).toBeNull();
  });

  it("returns nothing for something that is not a sitemap", () => {
    expect(parseSitemap("<html>erro</html>")).toEqual([]);
  });
});

describe("selectUrls", () => {
  it("keeps only this host's recent pages, each once", () => {
    expect(selectUrls(parseSitemap(XML), { origin: ORIGIN, now: NOW })).toEqual([
      "https://menulala.com/pt-BR",
      "https://menulala.com/m/fit-food?a=1&b=2",
    ]);
  });

  it("with all, sends every page of this host, dated or not", () => {
    expect(selectUrls(parseSitemap(XML), { origin: ORIGIN, now: NOW, all: true })).toEqual([
      "https://menulala.com/pt-BR",
      "https://menulala.com/pricing",
      "https://menulala.com/m/fit-food?a=1&b=2",
      "https://menulala.com/sem-data",
    ]);
  });
});

describe("buildPayload", () => {
  it("has the shape the protocol asks for", () => {
    expect(buildPayload(ORIGIN, ["https://menulala.com/pt-BR"])).toEqual({
      host: "menulala.com",
      key: INDEXNOW_KEY,
      keyLocation: `https://menulala.com/${INDEXNOW_KEY}.txt`,
      urlList: ["https://menulala.com/pt-BR"],
    });
  });

  it("matches the key file shipped in public/", () => {
    const file = fileURLToPath(new URL(`../../public/${INDEXNOW_KEY}.txt`, import.meta.url));
    expect(readFileSync(file, "utf8")).toBe(INDEXNOW_KEY);
    expect(INDEXNOW_KEY).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe("submitIndexNow", () => {
  function fakeFetch(over: { key?: string; sitemapStatus?: number; postStatus?: number } = {}) {
    return vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/sitemap.xml")) return new Response(XML, { status: over.sitemapStatus ?? 200 });
      if (url.endsWith(".txt")) return new Response(over.key ?? INDEXNOW_KEY);
      if (url === INDEXNOW_ENDPOINT) return new Response(null, { status: over.postStatus ?? 200 });
      throw new Error(`unexpected ${url}`);
    }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
  }

  it("posts the recent pages after checking the key file", async () => {
    const fetchImpl = fakeFetch();
    const result = await submitIndexNow({ origin: ORIGIN, now: NOW, fetchImpl });
    expect(result).toMatchObject({ ok: true, submitted: 2, status: 200 });
    const post = fetchImpl.mock.calls.find(([u]) => String(u) === INDEXNOW_ENDPOINT)!;
    expect(JSON.parse(post[1].body)).toEqual(
      buildPayload(ORIGIN, ["https://menulala.com/pt-BR", "https://menulala.com/m/fit-food?a=1&b=2"]),
    );
  });

  it("does not post on a dry run", async () => {
    const fetchImpl = fakeFetch();
    const result = await submitIndexNow({ origin: ORIGIN, now: NOW, all: true, dryRun: true, fetchImpl });
    expect(result).toMatchObject({ ok: true, submitted: 0, skipped: "dry-run" });
    expect(result.ok && result.urls).toHaveLength(4);
    expect(fetchImpl.mock.calls.some(([u]) => String(u) === INDEXNOW_ENDPOINT)).toBe(false);
  });

  it("does not post when the key file in production is wrong", async () => {
    const fetchImpl = fakeFetch({ key: "outra-coisa" });
    expect(await submitIndexNow({ origin: ORIGIN, now: NOW, fetchImpl })).toEqual({
      ok: false,
      error: "key-file-not-live",
    });
    expect(fetchImpl.mock.calls.some(([u]) => String(u) === INDEXNOW_ENDPOINT)).toBe(false);
  });

  it("does not post when nothing changed", async () => {
    const fetchImpl = fakeFetch();
    const result = await submitIndexNow({ origin: ORIGIN, now: new Date("2027-03-01T12:00:00Z"), fetchImpl });
    expect(result).toMatchObject({ ok: true, submitted: 0, skipped: "nothing-changed" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("reports failures instead of throwing", async () => {
    expect(await submitIndexNow({ origin: ORIGIN, now: NOW, fetchImpl: fakeFetch({ sitemapStatus: 500 }) })).toEqual({
      ok: false,
      error: "sitemap-500",
    });
    expect(await submitIndexNow({ origin: ORIGIN, now: NOW, fetchImpl: fakeFetch({ postStatus: 403 }) })).toEqual({
      ok: false,
      error: "indexnow-403",
    });
    const broken = vi.fn(async () => {
      throw new Error("sem rede");
    }) as unknown as typeof fetch;
    expect(await submitIndexNow({ origin: ORIGIN, now: NOW, fetchImpl: broken })).toEqual({
      ok: false,
      error: "sem rede",
    });
  });
});
