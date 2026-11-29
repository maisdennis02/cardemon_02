import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { PT_ONLY_PAGES } from "@/lib/seo";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "", className: "" });
  return { Geist: font, Geist_Mono: font, Encode_Sans_Expanded: font, Playfair_Display: font, Kalam: font, Anton: font };
});
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }));
// A request-time read would get "en", not pt-BR, and the lang check fails.
vi.mock("@/i18n", async () => {
  const ptBR = (await import("@/i18n/dictionaries/pt-BR")).default;
  return { getLocale: async () => "en", getDictionary: async () => ptBR };
});
vi.mock("@/lib/prisma", () => ({ prisma: { restaurant: { findMany: async () => [] } } }));

import * as page from "./page";
import { CRITERIA, DESCRIPTION, MENULALA_FITS, TITLE, UPDATED_ON } from "./content";
import { default as sitemap } from "../../sitemap";

const BASE = "https://menulala.com";
const DIR = fileURLToPath(new URL(".", import.meta.url));
const LLMS_TXT = fileURLToPath(new URL("../../../../public/llms.txt", import.meta.url));

// Owner's rule (29/11/2026): no competitor named anywhere a person or a
// crawler can see. Extend this list when a new one shows up in the market.
const COMPETITORS = [
  "goomer", "bite menu", "bitemenu", "rei do delivery", "comidai", "consumer", "anota", "cardápio web",
  "cardapioweb", "saipos", "cartelo", "ifood", "rappi", "aiqfome", "olaclick", "instadelivery",
];

beforeEach(() => {
  vi.stubEnv("APP_URL", BASE);
});

async function render(): Promise<string> {
  const layout = (await import("../layout")).default;
  return renderToStaticMarkup(await layout({ children: page.default() }));
}

describe("/cardapio-digital-gratis", () => {
  it("has its own canonical, a sized title and description, og:article dates", () => {
    const meta = page.metadata;
    expect(meta.alternates?.canonical).toBe("/cardapio-digital-gratis");
    expect(meta.alternates?.languages).toBeUndefined();
    expect(TITLE.length).toBeLessThanOrEqual(60);
    expect(DESCRIPTION.length).toBeGreaterThanOrEqual(120);
    expect(DESCRIPTION.length).toBeLessThanOrEqual(160);
    expect(meta.openGraph).toMatchObject({ type: "article", url: "/cardapio-digital-gratis", locale: "pt_BR", modifiedTime: UPDATED_ON });
  });

  it("is in the sitemap with the date printed on the page", async () => {
    const entry = (await sitemap()).find((e) => e.url === `${BASE}/cardapio-digital-gratis`);
    expect(entry).toBeDefined();
    expect(entry!.lastModified).toBe(UPDATED_ON);
    expect(PT_ONLY_PAGES.find((p) => p.path === "/cardapio-digital-gratis")?.lastModified).toBe(UPDATED_ON);
  });

  it("renders Portuguese, one h1, every criterion, and JSON-LD that parses", async () => {
    const html = await render();
    expect(html).toContain('<html lang="pt-BR"');
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    for (const c of CRITERIA) expect(html).toContain(c.title);
    expect(html).toMatch(new RegExp(`<time [^>]*${UPDATED_ON}`, "i"));
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const article = blocks.find((b) => b["@type"] === "Article");
    expect(article).toMatchObject({ dateModified: UPDATED_ON, mainEntityOfPage: `${BASE}/cardapio-digital-gratis` });
    expect(blocks.some((b) => b["@type"] === "BreadcrumbList")).toBe(true);
    // The footer links stay on the Portuguese legal pages.
    expect(html).toContain('href="/pt-BR/terms"');
  });

  it("names no competitor: page HTML (head, body, JSON-LD) and llms.txt", async () => {
    const sources = {
      html: (await render()).toLowerCase(),
      metadata: JSON.stringify(page.metadata).toLowerCase(),
      llms: readFileSync(LLMS_TXT, "utf8").toLowerCase(),
    };
    for (const [where, text] of Object.entries(sources)) {
      for (const name of COMPETITORS) {
        expect(text.includes(name), `${name} in ${where}`).toBe(false);
      }
    }
  });

  it("menulala's own numbers come from lib/pricing", () => {
    expect(MENULALA_FITS.join(" ")).toContain(`${FREE_ITEM_LIMIT} itens`);
    expect(MENULALA_FITS.join(" ")).toContain(`R$ ${pricesFor("BRL").monthly} por mês`);
  });

  it("stays static: no request-time API in its folder or layout", () => {
    const files = [...readdirSync(DIR).map((f) => join(DIR, f)), join(DIR, "../layout.tsx")].filter(
      (f) => /\.tsx?$/.test(f) && !f.endsWith(".test.tsx"),
    );
    for (const file of files) {
      const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(code, file).not.toMatch(/\bcookies\(|\bheaders\(|\bgetLocale\b|\bauth\(|next\/headers|@\/lib\/prisma/);
    }
  });
});
