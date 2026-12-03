import { describe, expect, it } from "vitest";
import { parsePastedList } from "@/lib/menu-parse";
import { appendSections } from "@/lib/menu-edit";
import { countItems, type Menu } from "@/lib/menu";
import { createPendingWork } from "./pending-work";

describe("createPendingWork", () => {
  it("has nothing to run until something registers", () => {
    expect(createPendingWork().run()).toBe(false);
  });

  it("runs what is pending once", () => {
    const pending = createPendingWork();
    let runs = 0;
    pending.set(() => runs++);
    expect(pending.run()).toBe(true);
    expect(pending.run()).toBe(false);
    expect(runs).toBe(1);
  });

  it("forgets what was withdrawn", () => {
    const pending = createPendingWork();
    let runs = 0;
    pending.set(() => runs++);
    pending.set(null);
    expect(pending.run()).toBe(false);
    expect(runs).toBe(0);
  });

  // The case from the recording: a list typed into the paste box, then Continue.
  it("keeps a pasted list when the owner moves on without confirming it", () => {
    let menu: Menu = { v: 1, sections: [] };
    const text = "X-Salada 27\nX-Bacon 31\nX-Dog 27";
    let n = 0;
    const pending = createPendingWork();
    pending.set(() => {
      menu = appendSections(menu, parsePastedList(text, () => `id${n++}`)).menu;
    });
    pending.run();
    expect(countItems(menu)).toBe(3);
  });
});
