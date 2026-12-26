import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "@/i18n/dictionaries/en";
import es from "@/i18n/dictionaries/es";
import ptBR from "@/i18n/dictionaries/pt-BR";
import { DictionaryProvider } from "@/i18n/provider";
import { GoogleMenuCard } from "./google-menu-card";

describe("GoogleMenuCard", () => {
  it.each([
    ["pt-BR", ptBR],
    ["en", en],
    ["es", es],
  ] as const)("shows this menu's link, the way to the profile and the steps (%s)", (locale, dictionary) => {
    const html = renderToStaticMarkup(
      <DictionaryProvider locale={locale} dictionary={dictionary}>
        <GoogleMenuCard slug="fit-food" />
      </DictionaryProvider>,
    );
    const g = dictionary.dashboard.googleMenu;
    for (const text of [g.title, g.copy, g.open, g.path, g.create]) expect(html).toContain(text);
    expect(html).toContain("/m/fit-food");
    expect(html).toContain('href="https://www.google.com/search?q=my+business"');
  });
});
