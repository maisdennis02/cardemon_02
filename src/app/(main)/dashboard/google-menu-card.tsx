"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckIcon, CopyIcon, ExternalIcon } from "@/components/icons";
import { useT } from "@/i18n/provider";
import { capture } from "@/lib/posthog";

const subscribe = () => () => {};
const getOrigin = () => window.location.origin;
const getServerOrigin = () => "";

// Google's own shortcut: signed in, it opens the business the account manages.
const PROFILE_URL = "https://www.google.com/search?q=my+business";
const CREATE_PROFILE_URL = "https://business.google.com/add";

/**
 * "Coloque seu cardápio no Google" — how the owner adds the menu link to their
 * Google Business Profile. Only they can do it, so the card copies the link and
 * walks them there. The pt-BR step names are the ones in Google's help page:
 * https://support.google.com/business/answer/9455840?hl=pt-BR
 */
export function GoogleMenuCard({ slug }: { slug: string }) {
  const t = useT();
  const g = t.dashboard.googleMenu;
  const origin = useSyncExternalStore(subscribe, getOrigin, getServerOrigin);
  const url = `${origin}/m/${slug}`;
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    if (!origin) return;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return; // the link stays on screen, selectable by hand
    }
    capture("google_menu_link_copied");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="card">
      <h2 className="text-lg font-bold text-[color:var(--color-navy)]">{g.title}</h2>
      <p className="mt-1 text-sm text-gray-600">{g.lead}</p>

      <ol className="mt-5 flex list-decimal flex-col gap-4 pl-5 text-sm text-gray-700 marker:font-bold">
        <li>
          <p>{g.stepCopy}</p>
          <p className="mt-2 select-all break-all rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-[color:var(--color-navy)]">
            {url}
          </p>
          <button type="button" onClick={copyUrl} disabled={!origin} className="btn btn-primary btn-sm mt-2">
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            {copied ? t.common.copied : g.copy}
          </button>
        </li>
        <li>
          <p>{g.stepOpen}</p>
          <a
            href={PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => capture("google_profile_opened")}
            className="btn btn-secondary btn-sm mt-2"
          >
            <ExternalIcon size={14} />
            {g.open}
          </a>
        </li>
        <li>
          <p>{g.stepPaste}</p>
          <p className="mt-1 font-bold text-[color:var(--color-navy)]">{g.path}</p>
        </li>
      </ol>

      <p className="mt-5 text-xs text-gray-500">
        {g.note}{" "}
        <a href={CREATE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline">
          {g.create}
        </a>
      </p>
    </section>
  );
}
