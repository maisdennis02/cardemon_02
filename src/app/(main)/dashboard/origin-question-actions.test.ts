import { beforeEach, describe, expect, it, vi } from "vitest";
import ptBR from "@/i18n/dictionaries/pt-BR";

const { prisma, sendFeedbackEmail } = vi.hoisted(() => ({
  prisma: { user: { findUnique: vi.fn() }, feedback: { create: vi.fn(), findFirst: vi.fn() } },
  sendFeedbackEmail: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/email", () => ({ sendFeedbackEmail }));
vi.mock("./guards", () => ({
  requireUserId: vi.fn(async () => "u1"),
  requireOwnedRestaurant: vi.fn(),
  dashT: vi.fn(async () => ptBR.dashboard),
}));
vi.mock("@/i18n", () => ({ getLocale: vi.fn(async () => "pt-BR") }));
vi.mock("@vercel/analytics/server", () => ({ track: vi.fn(async () => {}) }));
vi.mock("@/auth", () => ({ signOut: vi.fn() }));
vi.mock("@vercel/blob", () => ({ del: vi.fn() }));

import { answerOriginQuestion } from "./actions";

const form = (intent: "answer" | "skip", message?: string) => {
  const fd = new FormData();
  fd.set("intent", intent);
  if (message !== undefined) fd.set("message", message);
  return fd;
};
const account = (acquisition: unknown) => ({
  email: "dono@ze.com",
  acquisition,
  restaurants: [{ id: "r1", name: "Zé", slug: "ze", menuMode: "built", whatsappNumber: null, menuPublished: null }],
});

describe("answerOriginQuestion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(account({ utm_source: "chatgpt.com" }));
    prisma.feedback.findFirst.mockResolvedValue(null);
    prisma.feedback.create.mockResolvedValue({ id: "f1" });
    sendFeedbackEmail.mockResolvedValue(true);
  });

  it("stores the answer under the origin prefix, already answered, and e-mails it", async () => {
    const out = await answerOriginQuestion({}, form("answer", "  qual cardápio grátis para lanchonete?  "));
    expect(out).toEqual({ ok: true, skipped: false });
    const { data } = prisma.feedback.create.mock.calls[0][0];
    expect(data).toMatchObject({
      userId: "u1",
      restaurantId: "r1",
      message: "[origem-chatgpt] qual cardápio grátis para lanchonete?",
      locale: "pt-BR",
    });
    expect(data.answeredAt).toBeInstanceOf(Date);
    expect(sendFeedbackEmail).toHaveBeenCalledTimes(1);
  });

  it("'not now' stores the skip and sends no e-mail", async () => {
    const out = await answerOriginQuestion({}, form("skip"));
    expect(out).toEqual({ ok: true, skipped: true });
    expect(prisma.feedback.create.mock.calls[0][0].data.message).toBe("[origem-chatgpt] (pulou)");
    expect(sendFeedbackEmail).not.toHaveBeenCalled();
  });

  it("an empty answer gets its own error and stores nothing", async () => {
    const out = await answerOriginQuestion({}, form("answer", "   "));
    expect(out).toEqual({ error: ptBR.dashboard.originQuestion.errorEmpty });
    expect(prisma.feedback.create).not.toHaveBeenCalled();
  });

  it("refuses an account that did not come from ChatGPT", async () => {
    prisma.user.findUnique.mockResolvedValue(account({ utm_source: "instagram" }));
    const out = await answerOriginQuestion({}, form("answer", "oi"));
    expect(out).toEqual({ error: ptBR.dashboard.feedback.errorGeneric });
    expect(prisma.feedback.create).not.toHaveBeenCalled();
  });

  it("does not store a second row when one already exists", async () => {
    prisma.feedback.findFirst.mockResolvedValue({ id: "f0" });
    const out = await answerOriginQuestion({}, form("answer", "de novo"));
    expect(out).toEqual({ ok: true, skipped: false });
    expect(prisma.feedback.create).not.toHaveBeenCalled();
    expect(sendFeedbackEmail).not.toHaveBeenCalled();
  });
});
