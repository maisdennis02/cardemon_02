import { describe, expect, it } from "vitest";
import { ORIGIN_SKIPPED, cameFromChatgpt, isOriginRow, originAnswerMessage } from "./origin-question";

describe("cameFromChatgpt", () => {
  it("is true for the utm_source ChatGPT appends to its links", () => {
    expect(cameFromChatgpt({ utm_source: "chatgpt.com" })).toBe(true);
    expect(cameFromChatgpt({ utm_source: "ChatGPT.com" })).toBe(true);
  });

  it("is true for a chatgpt.com referrer with no UTM", () => {
    expect(cameFromChatgpt({ referrer: "chatgpt.com" })).toBe(true);
  });

  it("is false for other sources, for ad clicks and for accounts with no acquisition", () => {
    expect(cameFromChatgpt({ utm_source: "instagram" })).toBe(false);
    expect(cameFromChatgpt({ utm_source: "chatgpt.com", gclid: "x" })).toBe(false);
    expect(cameFromChatgpt(null)).toBe(false);
    expect(cameFromChatgpt("chatgpt.com")).toBe(false);
  });
});

describe("origin rows", () => {
  it("recognises an answer and a skip, and nothing else", () => {
    expect(isOriginRow(originAnswerMessage("qual cardápio grátis?"))).toBe(true);
    expect(isOriginRow(ORIGIN_SKIPPED)).toBe(true);
    expect(isOriginRow("Foto no item, por favor")).toBe(false);
  });
});
