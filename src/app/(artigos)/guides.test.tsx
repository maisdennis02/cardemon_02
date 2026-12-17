import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findExampleMenu } from "@/lib/example-menus";
import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { PT_ONLY_PAGES } from "@/lib/seo";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "", className: "" });
  return { Geist: font, Geist_Mono: font, Encode_Sans_Expanded: font, Playfair_Display: font, Kalam: font, Anton: font };
});
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }));
vi.mock("@/i18n", async () => {
  const ptBR = (await import("@/i18n/dictionaries/pt-BR")).default;
  return { getLocale: async () => "en", getDictionary: async () => ptBR };
});
vi.mock("@/lib/prisma", () => ({ prisma: { restaurant: { findMany: async () => [] } } }));

import type { GuideContent } from "./guide-article";
import { GUIDES } from "./guides";
import * as acai from "./cardapio-digital-para-acaiteria/page";
import * as burger from "./cardapio-digital-para-hamburgueria/page";
import * as commission from "./pedidos-pelo-whatsapp-sem-comissao/page";
import * as marmita from "./cardapio-digital-para-marmitaria/page";
import * as pizza from "./cardapio-digital-para-pizzaria/page";
import * as pdf from "./cardapio-em-pdf-ou-link/page";
import { GUIDE as ACAI } from "./cardapio-digital-para-acaiteria/content";
import { GUIDE as BURGER } from "./cardapio-digital-para-hamburgueria/content";
import { GUIDE as COMMISSION } from "./pedidos-pelo-whatsapp-sem-comissao/content";
import { GUIDE as MARMITA } from "./cardapio-digital-para-marmitaria/content";
import { GUIDE as PIZZA } from "./cardapio-digital-para-pizzaria/content";
import { GUIDE as PDF } from "./cardapio-em-pdf-ou-link/content";
import { default as sitemap } from "../sitemap";

const BASE = "https://menulala.com";
const HERE = fileURLToPath(new URL(".", import.meta.url));
const LLMS_TXT = fileURLToPath(new URL("../../../public/llms.txt", import.meta.url));

// Same list as cardapio-digital-gratis/page.test.tsx (owner's rule 29/11/2026).
const COMPETITORS = [
  "goomer", "bite menu", "bitemenu", "rei do delivery", "comidai", "consumer", "anota", "cardápio web",
  "cardapioweb", "saipos", "cartelo", "ifood", "rappi", "aiqfome", "olaclick", "instadelivery",
  "99food", "keeta",
];

beforeEach(() => {
  vi.stubEnv("APP_URL", BASE);
});

const CASES: [string, GuideContent, { default: () => React.ReactElement; metadata: unknown }][] = [
  ["acaiteria", ACAI, acai],
  ["hamburgueria", BURGER, burger],
  ["sem comissão", COMMISSION, commission],
  ["marmitaria", MARMITA, marmita],
  ["pizzaria", PIZZA, pizza],
  ["pdf ou link", PDF, pdf],
];

async function render(page: { default: () => React.ReactElement }): Promise<string> {
  const layout = (await import("./layout")).default;
  return renderToStaticMarkup(await layout({ children: page.default() }));
}

describe.each(CASES)("guide %s", (_, guide, page) => {
  it("has its own canonical, a sized title and description, og:article dates", () => {
    const meta = page.metadata as { alternates: { canonical: string; languages?: unknown }; openGraph: unknown };
    expect(meta.alternates.canonical).toBe(guide.path);
    expect(meta.alternates.languages).toBeUndefined();
    expect(guide.title.length).toBeLessThanOrEqual(60);
    expect(guide.description.length).toBeGreaterThanOrEqual(120);
    expect(guide.description.length).toBeLessThanOrEqual(160);
    expect(meta.openGraph).toMatchObject({ type: "article", url: guide.path, locale: "pt_BR", modifiedTime: guide.updatedOn });
  });

  it("is in the sitemap and PT_ONLY_PAGES with the date printed on the page", async () => {
    const entry = (await sitemap()).find((e) => e.url === `${BASE}${guide.path}`);
    expect(entry?.lastModified).toBe(guide.updatedOn);
    expect(PT_ONLY_PAGES.find((p) => p.path === guide.path)?.lastModified).toBe(guide.updatedOn);
  });

  it("renders Portuguese, one h1, every step, and Article + FAQPage + Breadcrumb JSON-LD", async () => {
    const html = await render(page);
    expect(html).toContain('<html lang="pt-BR"');
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    for (const s of guide.steps) expect(html).toContain(s.title);
    expect(html).toMatch(new RegExp(`<time [^>]*${guide.updatedOn}`, "i"));
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(blocks.find((b) => b["@type"] === "Article")).toMatchObject({ mainEntityOfPage: `${BASE}${guide.path}` });
    expect(blocks.find((b) => b["@type"] === "FAQPage")?.mainEntity).toHaveLength(guide.faq.length);
    expect(blocks.some((b) => b["@type"] === "BreadcrumbList")).toBe(true);
    // Links to every other guide, never to itself.
    for (const g of GUIDES) {
      expect(html.includes(`href="${g.path}"`), g.path).toBe(g.path !== guide.path);
    }
  });

  it("names no competitor, in the page or in llms.txt", async () => {
    const sources = {
      html: (await render(page)).toLowerCase(),
      metadata: JSON.stringify(page.metadata).toLowerCase(),
      llms: readFileSync(LLMS_TXT, "utf8").toLowerCase(),
    };
    for (const [where, text] of Object.entries(sources)) {
      for (const name of COMPETITORS) expect(text.includes(name), `${name} in ${where}`).toBe(false);
    }
  });

  it("its numbers come from lib/pricing", () => {
    const faq = guide.faq.map((f) => f.a).join(" ");
    expect(faq).toContain(`${FREE_ITEM_LIMIT} itens`);
    expect(faq).toContain(`R$ ${pricesFor("BRL").monthly} por mês`);
  });

  it("is listed in llms.txt", () => {
    expect(readFileSync(LLMS_TXT, "utf8")).toContain(`https://menulala.com${guide.path})`);
  });
});

describe.each([
  ["acaiteria", ACAI],
  ["hamburgueria", BURGER],
  ["marmitaria", MARMITA],
  ["pizzaria", PIZZA],
])("the %s example", (_, guide) => {
  it("is a Portuguese example menu whose item count the page states", () => {
    const example = findExampleMenu(guide.example!.slug);
    expect(example?.locale).toBe("pt-BR");
    const items = example!.built!.menu.sections.flatMap((s) => s.items).length;
    expect(guide.example!.body).toContain(`${items} itens`);
    expect(items).toBeLessThanOrEqual(FREE_ITEM_LIMIT);
  });
});

describe("the guides list", () => {
  it("is exactly PT_ONLY_PAGES", () => {
    expect(GUIDES.map((g) => g.path).sort()).toEqual(PT_ONLY_PAGES.map((p) => p.path).sort());
  });

  it("every guide folder stays static", () => {
    for (const dir of [...GUIDES.map((g) => g.path.slice(1)), "."]) {
      const full = join(HERE, dir);
      const files = readdirSync(full)
        .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.tsx"))
        .map((f) => join(full, f));
      for (const file of files) {
        const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
        expect(code, file).not.toMatch(/\bcookies\(|\bheaders\(|\bgetLocale\b|\bauth\(|next\/headers|@\/lib\/prisma/);
      }
    }
  });
});
