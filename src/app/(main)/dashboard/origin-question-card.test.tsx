import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ptBR from "@/i18n/dictionaries/pt-BR";
import { DictionaryProvider } from "@/i18n/provider";
import { OriginQuestionCardView } from "./origin-question-card";

// The one-time "o que você perguntou ao ChatGPT?" card on the dashboard home.

const render = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <DictionaryProvider locale="pt-BR" dictionary={ptBR}>
      {node}
    </DictionaryProvider>,
  );
const noop = () => {};
const c = ptBR.dashboard.originQuestion;

describe("OriginQuestionCardView", () => {
  it("asks the question with an optional textarea, a send and a 'not now' button", () => {
    const html = render(<OriginQuestionCardView state={{}} action={noop} pending={false} />);
    expect(html).toContain(c.title);
    expect(html).toContain(c.lead);
    expect(html).toMatch(/<textarea[^>]*name="message"/);
    expect(html).not.toMatch(/<textarea[^>]*required/);
    expect(html).toMatch(/<button[^>]*value="answer"/);
    expect(html).toMatch(/<button[^>]*value="skip"/);
    expect(html.match(/name="intent"/g)).toHaveLength(2);
    expect(html).toContain(`>${c.skip}<`);
  });

  it("thanks after an answer and drops the form", () => {
    const html = render(<OriginQuestionCardView state={{ ok: true }} action={noop} pending={false} />);
    expect(html).toContain(c.success);
    expect(html).not.toContain("<textarea");
  });

  it("disappears after 'not now'", () => {
    const html = render(<OriginQuestionCardView state={{ ok: true, skipped: true }} action={noop} pending={false} />);
    expect(html).toBe("");
  });

  it("shows the error the action returned, keeping the form", () => {
    const html = render(<OriginQuestionCardView state={{ error: c.errorEmpty }} action={noop} pending={false} />);
    expect(html).toContain("Escreva a resposta antes de enviar");
    expect(html).toContain("<textarea");
  });
});
