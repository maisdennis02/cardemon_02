"use client";

import { useActionState } from "react";
import { answerOriginQuestion, type ActionState } from "./actions";
import { useT } from "@/i18n/provider";
import { FEEDBACK_MAX_LENGTH } from "@/lib/feedback-limits";

/**
 * One optional question for accounts that arrived from ChatGPT: what did they
 * ask it? Shown once on the dashboard home; an answer or "Agora não" retires
 * it for good (see src/lib/origin-question.ts).
 */
export function OriginQuestionCard() {
  const [state, action, pending] = useActionState<ActionState, FormData>(answerOriginQuestion, {});
  return <OriginQuestionCardView state={state} action={action} pending={pending} />;
}

export function OriginQuestionCardView({
  state,
  action,
  pending,
}: {
  state: ActionState;
  action: (formData: FormData) => void;
  pending: boolean;
}) {
  const t = useT();
  const c = t.dashboard.originQuestion;
  const done = state.ok && !state.error;
  // "Agora não" answers with ok and nothing to thank for: the card just goes.
  if (done && state.skipped) return null;

  return (
    <section className="card">
      <h2 className="mb-1 text-lg font-bold">{c.title}</h2>
      <p className="mb-4 text-sm text-gray-600">{c.lead}</p>
      {done ? (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{c.success}</p>
      ) : (
        <form action={action} className="flex flex-col gap-3">
          <textarea
            name="message"
            maxLength={FEEDBACK_MAX_LENGTH}
            rows={3}
            placeholder={c.placeholder}
            aria-label={c.title}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
          />
          {state.error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" name="intent" value="answer" disabled={pending} className="btn btn-primary btn-sm">
              {pending ? c.sending : c.submit}
            </button>
            <button type="submit" name="intent" value="skip" disabled={pending} className="btn btn-ghost btn-sm">
              {c.skip}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
