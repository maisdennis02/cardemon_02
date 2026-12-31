"use client";

import Link from "next/link";
import { Fragment, useRef, useState, useSyncExternalStore } from "react";
import { useT } from "@/i18n/provider";
import { format, localeForCountry, type Locale } from "@/i18n/config";
import { capture } from "@/lib/posthog";
import { FREE_ITEM_LIMIT } from "@/lib/pricing";
import { countItems, formatPrice, visibleMenu, type Menu, type MenuItem, type MenuSection } from "@/lib/menu";
import { countPhotos } from "@/lib/menu-photos";
import { parseItemInput, parseItemLine } from "@/lib/menu-parse";
import {
  addItem,
  addSection,
  adoptSample,
  newId,
  moveItem,
  moveItemToSection,
  moveSection,
  removeItem,
  removeSection,
  renameSection,
  sampleMenu,
  showSamples,
  updateItem,
} from "@/lib/menu-edit";
import { MicButton } from "@/components/voice/mic-button";
import { speechLang } from "@/lib/speech";
import type { PendingWork } from "@/lib/pending-work";
import { ItemEditor } from "./item-editor";
import type { GroupTitles } from "./option-groups-editor";
import { PasteList } from "./paste-list";
import { SampleItems } from "./sample-items";

// The owner's "hide samples", per restaurant. Read through
// useSyncExternalStore so the server render (nothing dismissed) hydrates
// cleanly; without storage the samples just go with the first item.
const samplesHiddenKey = (restaurantId: string) => `menulala:samples-hidden:${restaurantId}`;
const noSubscribe = () => () => {};
function readSamplesHidden(restaurantId: string): boolean {
  try {
    return window.localStorage.getItem(samplesHiddenKey(restaurantId)) === "1";
  } catch {
    return false;
  }
}

// Step 2 (spec §3): sections and items. Name and price typed or dictated;
// ambiguous prices become items without a price.
export function StepItems({
  restaurantId,
  menu,
  setMenu,
  isPro,
  country,
  sectionSuggestions,
  groupTitles,
  onLeaveToPhotos,
  conciergeUrl = null,
  pending,
}: {
  // A pasted list not yet confirmed registers here (src/lib/pending-work.ts).
  pending?: PendingWork;
  restaurantId: string;
  menu: Menu;
  setMenu: (next: Menu) => void;
  isPro: boolean;
  country: string;
  sectionSuggestions: Record<Locale, string[]>;
  groupTitles: Record<Locale, GroupTitles>;
  // Saves what is pending before navigating, like the builder's Painel link.
  onLeaveToPhotos: () => void;
  // wa.me link to menulala with a ready message (src/lib/concierge-link.ts);
  // null hides the "we build it for you" offer.
  conciergeUrl?: string | null;
}) {
  const t = useT();
  const it = t.dashboard.builder.items;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newSection, setNewSection] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  // The last list added by "Colar lista". Undo is offered while the menu is
  // still exactly what the list left: any edit after it makes a new menu.
  const [pasted, setPasted] = useState<{ before: Menu; after: Menu; added: number } | null>(null);
  // The last section deleted, undone under the same rule. `index` is where it
  // was, so the notice shows up under the owner's finger and not off screen.
  const [removed, setRemoved] = useState<{ before: Menu; after: Menu; index: number } | null>(null);
  // The section whose add field should take the focus when it mounts: the
  // first item and a new section both swap in a field that wasn't there, and
  // dictating item after item must not need a tap on the screen.
  const [focusSectionId, setFocusSectionId] = useState<string | null>(null);
  const [hiddenNow, setHiddenNow] = useState(false);
  const hiddenStored = useSyncExternalStore(
    noSubscribe,
    () => readSamplesHidden(restaurantId),
    () => false,
  );

  const total = countItems(menu);
  // Items are dictated in the menu's language, which the country sets.
  const lang = speechLang(localeForCountry(country));
  const { menu: shown, hidden } = visibleMenu(menu, isPro);
  const visibleIds = new Set(shown.sections.flatMap((s) => s.items.map((i) => i.id)));
  const photoCount = countPhotos(menu);
  const used = new Set(menu.sections.map((s) => s.title?.toLowerCase()));
  const suggestions = sectionSuggestions[localeForCountry(country)].filter((s) => !used.has(s.toLowerCase()));
  // Samples follow the menu's language (the country), like the suggestions.
  const sample = sampleMenu(localeForCountry(country));
  const defaultGroupTitles = groupTitles[localeForCountry(country)];

  function adopt(itemId: string) {
    const { menu: next, newItemId } = adoptSample(menu, sample, itemId);
    if (!newItemId) return;
    setMenu(next);
    setEditingId(newItemId);
    capture("item_added", { via: "sample" });
  }

  function hideSamples() {
    setHiddenNow(true);
    try {
      window.localStorage.setItem(samplesHiddenKey(restaurantId), "1");
    } catch {
      // No storage: hidden for this visit only.
    }
  }

  function deleteSection(sectionId: string, index: number) {
    const after = removeSection(menu, sectionId);
    setMenu(after);
    setRemoved({ before: menu, after, index });
    capture("section_removed", { items: menu.sections[index].items.length });
  }

  function undoDeleteSection() {
    if (!removed) return;
    setMenu(removed.before);
    setRemoved(null);
    capture("section_remove_undone");
  }

  const removedNotice = removed && removed.after === menu && (
    <SectionRemovedNotice before={removed.before} after={removed.after} index={removed.index} onUndo={undoDeleteSection} />
  );

  function createSection(title: string) {
    const clean = title.trim().slice(0, 60);
    if (clean) {
      const id = newId();
      setMenu(addSection(menu, clean, id));
      setFocusSectionId(id);
    }
    setNewSection(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!isPro ? (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
              hidden > 0 ? "bg-amber-50 text-amber-700" : "bg-gray-100 text-gray-600"
            }`}
          >
            {format(it.counter, { n: total, limit: FREE_ITEM_LIMIT })}
          </span>
        ) : (
          <span />
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPasting(true)}>
          {it.paste}
        </button>
      </div>

      {hidden > 0 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {format(it.overLimitNotice, { limit: FREE_ITEM_LIMIT, hidden })}{" "}
          <Link href="/pricing" className="font-semibold underline">
            {it.seePro}
          </Link>
        </p>
      )}

      {pasting && (
        <PasteList
          menu={menu}
          setMenu={setMenu}
          onClose={() => setPasting(false)}
          onAdded={(before, after, added) => setPasted({ before, after, added })}
          lang={lang}
          pending={pending}
        />
      )}

      {pasted && pasted.after === menu && (
        <p className="flex items-center justify-between gap-3 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
          {format(it.pasteAdded, { n: pasted.added })}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              setMenu(pasted.before);
              setPasted(null);
              capture("paste_undone", { count: pasted.added });
            }}
          >
            {it.pasteUndo}
          </button>
        </p>
      )}

      {menu.sections.length === 0 && (
        <section className="card p-5">
          <AddItemField
            lang={lang}
            onAdd={(item) => {
              const next = addItem(menu, null, item);
              setMenu(next);
              setFocusSectionId(next.sections[0]?.id ?? null);
            }}
          />
          <p className="mt-3 text-sm text-gray-500">{it.empty}</p>
          {conciergeUrl && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <p className="text-sm text-gray-700">{it.conciergeLead}</p>
              <a
                href={conciergeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => capture("concierge_requested")}
                className="btn btn-sm mt-2 inline-flex bg-[#25d366] text-white hover:bg-[#1ebe5a]"
              >
                {it.conciergeButton}
              </a>
            </div>
          )}
        </section>
      )}

      {menu.sections.map((section, index) => (
        <Fragment key={section.id}>
          {removed?.index === index && removedNotice}
          <SectionBlock
            section={section}
            first={index === 0}
            last={index === menu.sections.length - 1}
            focusAdd={focusSectionId === section.id}
            lang={lang}
            country={country}
            defaultGroupTitles={defaultGroupTitles}
            visibleIds={visibleIds}
            restaurantId={restaurantId}
            isPro={isPro}
            photoCount={photoCount}
            editingId={editingId}
            setEditingId={setEditingId}
            sections={menu.sections}
            onRename={(title) => setMenu(renameSection(menu, section.id, title))}
            onMove={(dir) => setMenu(moveSection(menu, section.id, dir))}
            onRemove={() => deleteSection(section.id, index)}
            onAdd={(item) => setMenu(addItem(menu, section.id, item))}
            onItem={(itemId, patch) => setMenu(updateItem(menu, itemId, patch))}
            onItemMove={(itemId, dir) => setMenu(moveItem(menu, itemId, dir))}
            onItemMoveTo={(itemId, sectionId) => setMenu(moveItemToSection(menu, itemId, sectionId))}
            onItemRemove={(itemId) => {
              setMenu(removeItem(menu, itemId));
              setEditingId(null);
            }}
          />
        </Fragment>
      ))}
      {removed && removed.index >= menu.sections.length && removedNotice}

      {showSamples(menu, hiddenNow || hiddenStored) && (
        <SampleItems sample={sample} country={country} onAdopt={adopt} onHide={hideSamples} />
      )}

      <section className="flex flex-col gap-2">
        {menu.sections.length < 3 && suggestions.length > 0 && (
          <>
            <p className="text-sm text-gray-600">{it.suggestionsLead}</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button key={s} type="button" className="btn btn-secondary btn-sm" onClick={() => createSection(s)}>
                  {s}
                </button>
              ))}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNewSection("")}>
                {it.other}
              </button>
            </div>
          </>
        )}
        {newSection === null ? (
          <button type="button" className="btn btn-ghost self-start" onClick={() => setNewSection("")}>
            {it.newSection}
          </button>
        ) : (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              createSection(newSection);
            }}
          >
            <input
              autoFocus
              className="input min-w-0"
              maxLength={60}
              placeholder={it.newSectionName}
              aria-label={it.newSectionName}
              value={newSection}
              onChange={(e) => setNewSection(e.target.value)}
            />
            <MicButton
              value={newSection}
              onChange={(v) => setNewSection(v.slice(0, 60))}
              lang={lang}
              label={t.menu.order.mic}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              {it.add}
            </button>
          </form>
        )}
      </section>

      <Link
        href="/dashboard/fotos"
        className="self-start text-sm text-gray-600 underline"
        onClick={(e) => {
          e.preventDefault();
          capture("menu_mode_chosen", { mode: "photos" });
          onLeaveToPhotos();
        }}
      >
        {it.haveMenuPhotos} →
      </Link>
    </div>
  );
}

function SectionBlock({
  section,
  first,
  last,
  focusAdd,
  lang,
  country,
  defaultGroupTitles,
  visibleIds,
  restaurantId,
  isPro,
  photoCount,
  editingId,
  setEditingId,
  sections,
  onRename,
  onMove,
  onRemove,
  onAdd,
  onItem,
  onItemMove,
  onItemMoveTo,
  onItemRemove,
}: {
  section: MenuSection;
  first: boolean;
  last: boolean;
  focusAdd: boolean;
  lang: string;
  country: string;
  defaultGroupTitles: GroupTitles;
  visibleIds: Set<string>;
  restaurantId: string;
  isPro: boolean;
  photoCount: number;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  sections: MenuSection[];
  onRename: (title: string | null) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onAdd: (item: { name: string; priceCents: number | null }) => void;
  onItem: (itemId: string, patch: Partial<Omit<MenuItem, "id">>) => void;
  onItemMove: (itemId: string, dir: -1 | 1) => void;
  onItemMoveTo: (itemId: string, sectionId: string) => void;
  onItemRemove: (itemId: string) => void;
}) {
  const t = useT();
  const it = t.dashboard.builder.items;

  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-1">
        <input
          className="input flex-1 font-semibold"
          maxLength={60}
          aria-label={it.sectionTitle}
          placeholder={it.untitled}
          value={section.title ?? ""}
          onChange={(e) => onRename(e.target.value.trim() ? e.target.value : null)}
        />
        <IconButton label={it.moveUp} disabled={first} onClick={() => onMove(-1)}>
          ↑
        </IconButton>
        <IconButton label={it.moveDown} disabled={last} onClick={() => onMove(1)}>
          ↓
        </IconButton>
      </div>

      {section.items.length > 0 && (
        <ul className="divide-y divide-gray-100">
          {section.items.map((item, index) => {
            const visible = visibleIds.has(item.id);
            if (editingId === item.id) {
              return (
                <li key={item.id} className="py-2">
                  <ItemEditor
                    item={item}
                    sectionId={section.id}
                    sections={sections}
                    first={index === 0}
                    last={index === section.items.length - 1}
                    onChange={(patch) => onItem(item.id, patch)}
                    onMove={(dir) => onItemMove(item.id, dir)}
                    onMoveTo={(sectionId) => onItemMoveTo(item.id, sectionId)}
                    onRemove={() => onItemRemove(item.id)}
                    onDone={() => setEditingId(null)}
                    lang={lang}
                    country={country}
                    defaultGroupTitles={defaultGroupTitles}
                    restaurantId={restaurantId}
                    isPro={isPro}
                    photoCount={photoCount}
                    otherItems={sections
                      .flatMap((sec) => sec.items)
                      .filter((i) => i.id !== item.id && i.groups?.length)
                      .map((i) => ({ id: i.id, name: i.name, groups: i.groups ?? [] }))}
                  />
                </li>
              );
            }
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-label={format(t.dashboard.builder.editor.edit, { name: item.name })}
                  onClick={() => setEditingId(item.id)}
                  className={`flex w-full items-baseline gap-3 py-2.5 text-left ${visible ? "" : "opacity-40"}`}
                >
                  {item.photo ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={item.photo.thumb} alt="" width={44} height={44} className="size-11 shrink-0 self-center rounded-lg object-cover" />
                  ) : (
                    <span aria-hidden className="size-11 shrink-0 self-center rounded-lg border-2 border-dashed border-gray-200" />
                  )}
                  <span className="flex-1">
                    <span className="font-medium">{item.name}</span>
                    {item.groups && item.groups.length > 0 && (
                      <span className="block text-xs text-gray-500">
                        {item.groups.length === 1
                          ? t.dashboard.builder.editor.groupsTagOne
                          : format(t.dashboard.builder.editor.groupsTag, { n: item.groups.length })}
                      </span>
                    )}
                    {!visible && <span className="block text-xs text-amber-700">{it.overLimit}</span>}
                  </span>
                  {item.priceCents === null ? (
                    <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
                      {it.noPrice}
                    </span>
                  ) : (
                    <span className="whitespace-nowrap font-bold tabular-nums">{formatPrice(item.priceCents, country)}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <AddItemField onAdd={onAdd} autoFocus={focusAdd} lang={lang} />

      {/* Spelled out and at the foot of the card: as a "×" on top it read as
          "close" while an item was open, and owners deleted sections with it.
          A lone untitled section with items has nothing to delete. */}
      {(sections.length > 1 || section.title !== null || section.items.length === 0) && (
        <button
          type="button"
          className="min-h-11 self-start text-sm text-gray-500 underline hover:text-red-600"
          onClick={onRemove}
        >
          {it.removeSection}
        </button>
      )}
    </section>
  );
}

// Says where the items went: they join the neighbouring section, never vanish.
export function SectionRemovedNotice({
  before,
  after,
  index,
  onUndo,
}: {
  before: Menu;
  after: Menu;
  index: number;
  onUndo: () => void;
}) {
  const it = useT().dashboard.builder.items;
  const hadItems = before.sections[index].items.length > 0;
  const target = after.sections[Math.max(index - 1, 0)]?.title;
  const text = !hadItems
    ? it.sectionRemoved
    : target
      ? format(it.sectionRemovedInto, { target })
      : it.sectionRemovedKept;
  return (
    <p role="status" className="flex items-center justify-between gap-3 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
      {text}
      <button type="button" className="min-h-11 shrink-0 font-semibold underline" onClick={onUndo}>
        {it.pasteUndo}
      </button>
    </p>
  );
}

// Name and price each get a field: owners on a phone typed the name alone and
// fixed the price in the editor. Enter on the name jumps to the price unless
// the line already carries one ("X-Burguer 25,90", often dictated); Enter on
// the price adds the item and brings the focus back to the name, so item
// after item never needs a tap on the screen.
function AddItemField({
  onAdd,
  autoFocus = false,
  lang,
}: {
  onAdd: (item: { name: string; priceCents: number | null }) => void;
  autoFocus?: boolean;
  lang: string;
}) {
  const t = useT();
  const it = t.dashboard.builder.items;
  const [line, setLine] = useState("");
  const [price, setPrice] = useState("");
  const [invalid, setInvalid] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);

  function submit() {
    const parsed = parseItemInput(line, price);
    if (!parsed) return;
    if (parsed === "invalid") {
      setInvalid(true);
      priceRef.current?.focus();
      return;
    }
    onAdd(parsed);
    capture("item_added", { via: "typed", price_field: price.trim() !== "" });
    setLine("");
    setPrice("");
    setInvalid(false);
    nameRef.current?.focus();
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex gap-2">
        <input
          ref={nameRef}
          className="input min-w-0"
          enterKeyHint="next"
          autoFocus={autoFocus}
          autoComplete="off"
          maxLength={80}
          placeholder={it.addPlaceholder}
          aria-label={it.addPlaceholder}
          value={line}
          onChange={(e) => setLine(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || price.trim()) return;
            if (parseItemLine(line)?.priceCents != null) return;
            e.preventDefault();
            if (line.trim()) priceRef.current?.focus();
          }}
        />
        <MicButton value={line} onChange={setLine} lang={lang} label={t.menu.order.mic} />
      </div>
      <div className="flex gap-2">
        <input
          ref={priceRef}
          className={`input w-32 tabular-nums ${invalid ? "border-red-500" : ""}`}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          placeholder={it.pricePlaceholder}
          aria-label={it.pricePlaceholder}
          aria-invalid={invalid}
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setInvalid(false);
          }}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={!line.trim()}>
          {it.add}
        </button>
      </div>
      {invalid ? (
        <span className="text-xs text-red-600">{t.dashboard.builder.editor.invalidPrice}</span>
      ) : (
        <span className="text-xs text-gray-500">{it.addHint}</span>
      )}
    </form>
  );
}

export function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-lg text-gray-600 hover:bg-gray-100 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
