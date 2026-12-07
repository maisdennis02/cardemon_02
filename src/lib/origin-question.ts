import { acquisitionSource, asAcquisition } from "@/lib/acquisition";

/**
 * "O que você perguntou ao ChatGPT?" — a one-time, optional question on the
 * dashboard for accounts whose first visit came from ChatGPT. ChatGPT sends
 * us the visitor but never the question, and that question is what tells us
 * which conversations recommend the product.
 *
 * The answer is stored as a Feedback row with a fixed prefix and answeredAt
 * already set: it is read in /api/admin/feedback with everything else, never
 * waits for a reply, and needs no table of its own.
 */

export const ORIGIN_PREFIX = "[origem-chatgpt] ";
export const ORIGIN_SKIPPED = `${ORIGIN_PREFIX}(pulou)`;

/** True when the account's first touch was a link shown by ChatGPT. */
export function cameFromChatgpt(acquisition: unknown): boolean {
  return acquisitionSource(asAcquisition(acquisition)).includes("chatgpt");
}

export function originAnswerMessage(answer: string): string {
  return `${ORIGIN_PREFIX}${answer}`;
}

/** Matches both an answer and a "not now": either one retires the card. */
export function isOriginRow(message: string): boolean {
  return message.startsWith(ORIGIN_PREFIX);
}
