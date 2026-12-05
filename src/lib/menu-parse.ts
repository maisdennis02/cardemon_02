// Turns what an owner types (or dictates) into menu items. The rule is to be
// sure or say nothing: a line whose price is ambiguous becomes an item with no
// price, which the builder marks for completion. A wrong price shown to diners
// is worse than a missing one.
// Design: docs/superpowers/specs/2026-10-09-construtor-de-cardapio-design.md §3

import type { MenuItem, MenuSection } from "@/lib/menu";

const NAME_MAX = 80;
const TITLE_MAX = 60;

// A price sits at the very end of the line and is preceded by a space (or a
// currency sign), so "500ml", "35cm" and "1.250" never read as prices.
const CURRENCY = String.raw`(?:^|\s)(?:r\$\s*|\$\s*)?`;
// "25 e 90", "25 reais e 90", "25 reais e 90 centavos", "8 reais e 5 centavos"
const REAIS_AND_CENTS = new RegExp(`${CURRENCY}(\\d{1,5})\\s+(?:reais\\s+)?e\\s+(\\d{1,2})(\\s+centavos)?$`, "i");
// "25", "25,9", "25,90", "25.90", optionally followed by "reais"
const DECIMAL = new RegExp(`${CURRENCY}(\\d{1,5})(?:[.,](\\d{1,2}))?(?:\\s+reais)?$`, "i");

function cents(whole: string, fraction: string | undefined): number {
  const frac = fraction ? (fraction.length === 1 ? Number(fraction) * 10 : Number(fraction)) : 0;
  return Number(whole) * 100 + frac;
}

function cleanName(raw: string): string {
  return raw
    .replace(/[\s\-–—|:….]+$/, "")
    .trim()
    .slice(0, NAME_MAX);
}

export function parseItemLine(line: string): { name: string; priceCents: number | null } | null {
  const text = line.replace(/\s+/g, " ").trim();
  if (!text) return null;
  // Dictation (iOS by default) ends the phrase with a period.
  const body = text.replace(/[.,;!]+$/, "").trim();

  const spoken = REAIS_AND_CENTS.exec(body);
  if (spoken) {
    const [, whole, fraction, centavosWord] = spoken;
    // "8 e 5 centavos" is 8,05. A bare "8 e 5" could be 8,05 or 8,50: no price.
    if (!centavosWord && fraction.length === 1) return { name: text.slice(0, NAME_MAX), priceCents: null };
    const name = cleanName(body.slice(0, spoken.index));
    if (name) return { name, priceCents: Number(whole) * 100 + Number(fraction) };
    return { name: text.slice(0, NAME_MAX), priceCents: null };
  }

  const m = DECIMAL.exec(body);
  if (m) {
    const name = cleanName(body.slice(0, m.index));
    if (name) return { name, priceCents: cents(m[1], m[2]) };
  }
  return { name: text.slice(0, NAME_MAX), priceCents: null };
}

// Reads a price typed on its own with the same rule as an item line, so
// "25,90", "R$ 25" and "25 e 90" all work. Blank is no price; anything else
// that doesn't read as a price is "invalid", never a guess.
export function parsePrice(text: string): number | null | "invalid" {
  if (!text.trim()) return null;
  return parseItemLine(`x ${text}`)?.priceCents ?? "invalid";
}

// The add row: a name field and a price field. With a price in its own field
// the name is taken as typed; with the price field empty a dictated
// "name price" line still splits as before.
export function parseItemInput(
  nameText: string,
  priceText: string,
): { name: string; priceCents: number | null } | "invalid" | null {
  const name = nameText.replace(/\s+/g, " ").trim();
  if (!name) return null;
  const price = parsePrice(priceText);
  if (price === "invalid") return "invalid";
  if (price === null) return parseItemLine(name);
  return { name: name.slice(0, NAME_MAX), priceCents: price };
}

const DESCRIPTION_MAX = 200;
// What a chat or a notes app puts in front of a line: "- ", "• ", "* ", "✅ ",
// a markdown "## ". Never a digit: "2 Coxinhas 10" is an item.
const BULLET = /^\s*(?:[-–—•·*▪●◦➤►✅✔☑]+|#{1,6})\s+/u;
// A price written out in full: "R$ 5", "R$5,00", or a bare "5,00".
const PRICE_TOKEN = /(?:^|\s)(?:r\$\s*\d{1,5}(?:[.,]\d{1,2})?|\d{1,5},\d{2})(?=$|[\s|/;,])/gi;

type PastedLine = { name: string; priceCents: number | null; description?: string };

// One pasted line. Lists come from WhatsApp and chat assistants, with bullets,
// markdown bold and sizes on one line ("Misto — R$ 5,00 | R$ 7,00 | R$ 10,00").
// Several prices on a line are sizes we cannot name, so the item comes without
// a price and keeps the prices as written in its description (seen 04/12/2026:
// the last price became the item's price and the others stayed in the name).
function parsePastedLine(raw: string): PastedLine | null {
  const text = raw.replace(/\*\*|__/g, "").replace(BULLET, "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  const prices = [...text.matchAll(PRICE_TOKEN)];
  if (prices.length >= 2) {
    const start = prices[0].index ?? 0;
    const name = cleanName(text.slice(0, start));
    const description = text.slice(start).trim().slice(0, DESCRIPTION_MAX);
    if (name) return { name, priceCents: null, description };
  }
  return parseItemLine(text);
}

// "Colar lista": one item per line. An unpriced line is a section title when
// the next line has a price; otherwise it is an item still missing its price.
// In a list that has prices, what comes before the first title is the heading
// of the message (the restaurant's name, a greeting), not items.
export function parsePastedList(text: string, newId: () => string): MenuSection[] {
  const parsed = text
    .split(/\r?\n/)
    .map(parsePastedLine)
    .filter((l): l is PastedLine => l !== null);
  const hasValue = (l: PastedLine | undefined) => !!l && (l.priceCents !== null || l.description !== undefined);
  const firstTitle = parsed.findIndex((l, i) => !hasValue(l) && hasValue(parsed[i + 1]));
  const headingOnly = firstTitle > 0 && parsed.slice(0, firstTitle).every((l) => !hasValue(l));
  const lines = headingOnly ? parsed.slice(firstTitle) : parsed;

  const sections: MenuSection[] = [];
  let current: MenuSection | null = null;

  lines.forEach((line, i) => {
    if (!hasValue(line) && hasValue(lines[i + 1])) {
      current = { id: newId(), title: line.name.slice(0, TITLE_MAX), items: [] };
      sections.push(current);
      return;
    }
    if (!current) {
      current = { id: newId(), title: null, items: [] };
      sections.push(current);
    }
    const item: MenuItem = {
      id: newId(),
      name: line.name,
      priceCents: line.priceCents,
      ...(line.description && { description: line.description }),
    };
    current.items.push(item);
  });

  return sections;
}
