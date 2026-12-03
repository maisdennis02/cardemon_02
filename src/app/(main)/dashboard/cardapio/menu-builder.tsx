"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/provider";
import { localeForCountry, type Locale } from "@/i18n/config";
import { capture } from "@/lib/posthog";
import { RefusedSaveError, createAutosaver, type AutosaveStatus } from "@/lib/autosave";
import { createPendingWork } from "@/lib/pending-work";
import type { Menu, MenuTheme } from "@/lib/menu";
import { saveMenuDraft, saveMenuVisual } from "../menu-actions";
import { StepVisual } from "./step-visual";
import { StepItems } from "./step-items";
import type { GroupTitles } from "./option-groups-editor";
import { StepPreview, type PreviewLabels } from "./step-preview";

export type BuilderStep = "visual" | "items" | "preview";
const STEPS: BuilderStep[] = ["visual", "items", "preview"];

// address/hours: shown under the name in the previews, as on the public menu.
export type BuilderRestaurant = {
  id: string;
  slug: string;
  name: string;
  hasWhatsapp: boolean;
  address: string | null;
  hours: string | null;
};

// The builder (spec §3). Holds the menu being edited and autosaves it as a
// draft; country and look are saved when the owner leaves the first step.
// Before the first publish it is a step-by-step flow; afterwards it opens on
// the items, with the steps as tabs.
export function MenuBuilder({
  restaurant,
  initialTheme,
  initial,
  hasPublished,
  isPro,
  sectionSuggestions,
  groupTitles,
  previewLabels,
  defaultCountry,
  hasCountry,
  draftRev,
  conciergeUrl = null,
}: {
  restaurant: BuilderRestaurant;
  initialTheme: MenuTheme;
  initial: { menu: Menu; draftWasInvalid: boolean };
  // menuRev of the stored draft when the page loaded (menu-photos.ts).
  draftRev: string;
  conciergeUrl?: string | null;
  hasPublished: boolean;
  isPro: boolean;
  sectionSuggestions: Record<Locale, string[]>;
  groupTitles: Record<Locale, GroupTitles>;
  previewLabels: Record<Locale, PreviewLabels>;
  defaultCountry: string;
  hasCountry: boolean;
}) {
  const t = useT();
  const b = t.dashboard.builder;
  const router = useRouter();

  const [step, setStep] = useState<BuilderStep>(hasPublished ? "items" : "visual");
  const [menu, setMenuState] = useState(initial.menu);
  const [theme, setTheme] = useState(initialTheme);
  const [country, setCountry] = useState(defaultCountry);
  // An unsaved country (none stored yet) counts as a pending visual change.
  const [visualDirty, setVisualDirty] = useState(!hasCountry);
  // Whether the owner changed the look by hand (the untouched default country
  // is saved too, but leaving without it is nothing to warn about).
  const [visualEdited, setVisualEdited] = useState(false);
  const [visualSaving, setVisualSaving] = useState(false);
  const [visualError, setVisualError] = useState<string | null>(null);
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [showDraftNotice, setShowDraftNotice] = useState(initial.draftWasInvalid);

  // Why the server refused the last save (photo cap…), shown in place of
  // the generic error until a save goes through.
  const [refusedMessage, setRefusedMessage] = useState<string | null>(null);
  // The stored draft's revision as this tab last saw it: echoed on every
  // save so a stale tab's save deletes no photo blob.
  const draftRevRef = useRef(draftRev);

  const saver = useRef<ReturnType<typeof createAutosaver<Menu>> | null>(null);
  useEffect(() => {
    const s = createAutosaver<Menu>({
      save: async (value) => {
        const res = await saveMenuDraft({ restaurantId: restaurant.id, menu: value, baseRev: draftRevRef.current });
        // The server answered no: the same menu would be refused again.
        if (res.error) throw new RefusedSaveError(res.error);
        if (res.rev) draftRevRef.current = res.rev;
        setRefusedMessage(null);
      },
      onStatus: setStatus,
      onRefused: setRefusedMessage,
    });
    saver.current = s;
    // Leaving the builder inside the app (the Painel link, the Back button) is
    // not an unload: save what is pending instead of dropping it.
    return () => void s.flush();
  }, [restaurant.id]);

  // Edits arrive as the result of a pure operation on the current menu; an
  // operation with nothing to do returns the same object and saves nothing.
  const menuRef = useRef(initial.menu);
  const setMenu = useCallback((next: Menu) => {
    if (next === menuRef.current) return;
    menuRef.current = next;
    setMenuState(next);
    saver.current?.push(next);
  }, []);

  // A list typed into "Colar lista" and not confirmed: leaving the items step
  // adds it instead of dropping it.
  const [pendingItems] = useState(createPendingWork);

  useEffect(() => {
    capture("builder_step", { step });
  }, [step]);

  // Leaving with edits that never reached the server: let the browser ask.
  const unsaved = status === "pending" || status === "saving" || status === "error" || visualEdited;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  function changeTheme(next: MenuTheme) {
    setTheme(next);
    setVisualDirty(true);
    setVisualEdited(true);
  }

  function changeCountry(next: string) {
    setCountry(next);
    setVisualDirty(true);
    setVisualEdited(true);
  }

  // Saves the country and look when they changed. False when that failed.
  async function saveVisual(): Promise<boolean> {
    if (!visualDirty) return true;
    setVisualSaving(true);
    setVisualError(null);
    const res = await saveMenuVisual({ restaurantId: restaurant.id, country, theme }).catch(() => ({
      error: b.visual.saveFailed,
    }));
    setVisualSaving(false);
    if (res.error) {
      setVisualError(res.error);
      return false;
    }
    setVisualDirty(false);
    setVisualEdited(false);
    return true;
  }

  async function goTo(next: BuilderStep) {
    if (next === step) return;
    if (step === "visual" && !(await saveVisual())) return;
    pendingItems.run();
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  // Leaving the builder by a link: save the look and the pending items first.
  async function leaveTo(href: string) {
    if (!(await saveVisual())) return;
    pendingItems.run();
    await saver.current?.flush();
    router.push(href);
  }

  const index = STEPS.indexOf(step);
  const tabs = hasPublished;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/60">
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-[color:var(--color-navy)]"
            onClick={(e) => {
              e.preventDefault();
              void leaveTo("/dashboard");
            }}
          >
            {b.backToDashboard}
          </Link>
          <span
            className={`text-xs tabular-nums ${status === "error" ? "text-red-600" : "text-gray-500"}`}
            aria-live="polite"
          >
            {status === "idle" ? "" : status === "error" && refusedMessage ? refusedMessage : b.status[status]}
          </span>
        </div>
        <nav className="mx-auto flex max-w-lg px-4" aria-label={b.title}>
          {STEPS.map((s, i) => {
            const active = s === step;
            const reachable = tabs || i <= index;
            return (
              <button
                key={s}
                type="button"
                disabled={!reachable || visualSaving}
                onClick={() => goTo(s)}
                aria-current={active ? "step" : undefined}
                className={`flex-1 border-b-2 py-2 text-sm font-semibold transition ${
                  active
                    ? "border-[color:var(--color-brand)] text-[color:var(--color-brand)]"
                    : "border-transparent text-gray-500 disabled:opacity-40"
                }`}
              >
                {tabs ? b.steps[s] : `${i + 1}. ${b.steps[s]}`}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-6">
        {showDraftNotice && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <p>{b.draftInvalid}</p>
            <button type="button" className="font-semibold" onClick={() => setShowDraftNotice(false)}>
              {b.dismiss}
            </button>
          </div>
        )}

        {step === "visual" && (
          <StepVisual
            restaurant={restaurant}
            country={country}
            onCountry={changeCountry}
            theme={theme}
            onTheme={changeTheme}
          />
        )}
        {step === "items" && (
          <StepItems
            restaurantId={restaurant.id}
            menu={menu}
            setMenu={setMenu}
            isPro={isPro}
            country={country}
            sectionSuggestions={sectionSuggestions}
            groupTitles={groupTitles}
            onLeaveToPhotos={() => void leaveTo("/dashboard/fotos")}
            pending={pendingItems}
            conciergeUrl={conciergeUrl}
          />
        )}
        {step === "preview" && (
          <StepPreview
            restaurant={restaurant}
            menu={menu}
            theme={theme}
            country={country}
            labels={previewLabels[localeForCountry(country)]}
            isPro={isPro}
            settle={() => saver.current?.settle() ?? Promise.resolve()}
            baseRev={() => draftRevRef.current}
          />
        )}

        {visualError && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{visualError}</p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          {!tabs && index > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => goTo(STEPS[index - 1])}>
              {b.back}
            </button>
          ) : (
            <span />
          )}
          {!tabs && index < STEPS.length - 1 && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={visualSaving}
              onClick={() => goTo(STEPS[index + 1])}
            >
              {visualSaving ? b.saving : b.next}
            </button>
          )}
          {tabs && step === "visual" && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={visualSaving || !visualDirty}
              onClick={() => goTo("items")}
            >
              {visualSaving ? b.saving : b.save}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
