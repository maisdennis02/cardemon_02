import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ptBR from "@/i18n/dictionaries/pt-BR";
import { DictionaryProvider } from "@/i18n/provider";
import type { Menu, OptionGroup } from "@/lib/menu";
import { removeSection } from "@/lib/menu-edit";
import { SectionRemovedNotice, StepItems } from "./step-items";

const g = (id: string): OptionGroup => ({
  id, title: id, min: 0, max: 1, options: [{ id: `${id}o`, name: "A", priceCents: 0 }],
});

function render(menu: Menu, conciergeUrl: string | null = null): string {
  return renderToStaticMarkup(
    <DictionaryProvider locale="pt-BR" dictionary={ptBR}>
      <StepItems
        conciergeUrl={conciergeUrl}
        restaurantId="r1"
        menu={menu}
        setMenu={() => {}}
        isPro
        country="BR"
        sectionSuggestions={{ "pt-BR": [], es: [], en: [] }}
        groupTitles={{ "pt-BR": { required: "x", extras: "x" }, es: { required: "x", extras: "x" }, en: { required: "x", extras: "x" } }}
        onLeaveToPhotos={() => {}}
      />
    </DictionaryProvider>,
  );
}

describe("StepItems closed row", () => {
  const menu: Menu = {
    v: 1,
    sections: [{
      id: "s1", title: null,
      items: [
        { id: "i1", name: "Pizza", priceCents: 3000, groups: [g("a"), g("b")] },
        { id: "i2", name: "Suco", priceCents: 800, groups: [g("c")] },
        { id: "i3", name: "Agua", priceCents: 400 },
      ],
    }],
  };
  it("tags items by their number of groups", () => {
    const html = render(menu);
    expect(html).toContain("2 grupos");
    expect(html).toContain("1 grupo<");
    expect(html.match(/grupos?</g)).toHaveLength(2);
  });
});

describe("StepItems concierge offer", () => {
  const url = "https://wa.me/5511987654321?text=oi";
  const empty: Menu = { v: 1, sections: [] };
  const oneItem: Menu = { v: 1, sections: [{ id: "s1", title: null, items: [{ id: "i1", name: "Pastel", priceCents: 1200 }] }] };

  it("offers to build the menu from a photo while the menu is empty", () => {
    const html = render(empty, url);
    expect(html).toContain(ptBR.dashboard.builder.items.conciergeButton);
    expect(html).toContain(`href="${url.replace("&", "&amp;")}"`);
  });

  it("drops the offer once there is an item", () => {
    expect(render(oneItem, url)).not.toContain(ptBR.dashboard.builder.items.conciergeButton);
  });

  it("stays hidden when no concierge number is configured", () => {
    expect(render(empty, null)).not.toContain(ptBR.dashboard.builder.items.conciergeButton);
  });
});

describe("StepItems deleting a section", () => {
  const items = ptBR.dashboard.builder.items;
  const section = (id: string, title: string | null, names: string[]) => ({
    id, title, items: names.map((name) => ({ id: `${id}-${name}`, name, priceCents: 100 })),
  });
  const notice = (before: Menu, index: number) =>
    renderToStaticMarkup(
      <DictionaryProvider locale="pt-BR" dictionary={ptBR}>
        <SectionRemovedNotice before={before} after={removeSection(before, before.sections[index].id)} index={index} onUndo={() => {}} />
      </DictionaryProvider>,
    );

  it("spells the button out instead of a × that reads as close", () => {
    const html = render({ v: 1, sections: [section("a", "Porções", ["x"]), section("b", "Carnes", ["y"])] });
    expect(html.match(new RegExp(`>${items.removeSection}<`, "g"))).toHaveLength(2);
    expect(html).not.toContain("×");
  });

  it("has nothing to delete on a lone untitled section with items", () => {
    expect(render({ v: 1, sections: [section("a", null, ["x"])] })).not.toContain(items.removeSection);
  });

  it("names the section that received the items, and offers undo", () => {
    const menu: Menu = { v: 1, sections: [section("a", "Porções", ["x"]), section("b", "Carnes", ["y"]), section("c", "Peixes", ["z"])] };
    expect(notice(menu, 0)).toContain("foram para “Carnes”");
    expect(notice(menu, 2)).toContain("foram para “Carnes”");
    expect(notice(menu, 0)).toContain(items.pasteUndo);
  });

  it("does not claim items moved when none did", () => {
    expect(notice({ v: 1, sections: [section("a", "Porções", []), section("b", "Carnes", ["y"])] }, 0)).toContain(`${items.sectionRemoved}<`);
    expect(notice({ v: 1, sections: [section("a", "Porções", ["x"])] }, 0)).toContain(items.sectionRemovedKept);
  });
});
