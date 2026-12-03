// Something the owner typed but has not confirmed yet (a pasted list still in
// its box), which moving on must not drop. Whoever holds it registers how to
// finish it; whoever moves on runs it first.
//
// Why: on 2026-12-01 an owner typed 13 items into "Colar lista", tapped the
// builder's Continue instead of "Adicionar 13 itens", landed on an empty
// preview with Publish disabled, and left.
export type PendingWork = {
  // The way to finish what is pending, or null when nothing is.
  set(finish: (() => void) | null): void;
  // Finishes what is pending, once. True when there was something.
  run(): boolean;
};

export function createPendingWork(): PendingWork {
  let finish: (() => void) | null = null;
  return {
    set(next) {
      finish = next;
    },
    run() {
      const current = finish;
      if (!current) return false;
      finish = null;
      current();
      return true;
    },
  };
}
