import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { jsonLdScript } from "@/lib/json-ld";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import {
  CHECKLIST,
  CRITERIA,
  DESCRIPTION,
  H1,
  INTRO,
  MENULALA_DOES_NOT,
  MENULALA_FITS,
  TITLE,
  UPDATED_ON,
  UPDATED_ON_LABEL,
} from "./content";

// /cardapio-digital-gratis — Portuguese only (PT_ONLY_PAGES in lib/seo.ts).
// A buying guide that names no competitor (see content.ts). Static: nothing
// here reads the request.

const PATH = "/cardapio-digital-gratis";
// First publication; UPDATED_ON is the last change to the copy.
const PUBLISHED_ON = "2026-11-29";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    type: "article",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: PATH,
    locale: "pt_BR",
    images: [{ ...OG_IMAGE, alt: TITLE }],
    publishedTime: PUBLISHED_ON,
    modifiedTime: UPDATED_ON,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE.url],
  },
};

export function guideLd(base: string) {
  const url = `${base}${PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: H1,
      description: DESCRIPTION,
      inLanguage: "pt-BR",
      datePublished: PUBLISHED_ON,
      dateModified: UPDATED_ON,
      image: `${base}${OG_IMAGE.url}`,
      mainEntityOfPage: url,
      author: { "@type": "Organization", name: SITE_NAME, url: base },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: base,
        logo: { "@type": "ImageObject", url: `${base}/logo.png` },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${base}/pt-BR` },
        { "@type": "ListItem", position: 2, name: "Como escolher um cardápio digital grátis", item: url },
      ],
    },
  ];
}

const H2 = "text-2xl font-bold text-[color:var(--color-navy)]";

export default function ChooseFreeMenuGuidePage() {
  const base = siteUrl();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {guideLd(base).map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(ld) }} />
      ))}
      <header className="border-b border-gray-100">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Logo href="/pt-BR" />
          <Link
            href="/signup"
            className="rounded-full bg-[color:var(--color-brand)] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
          >
            Criar cardápio grátis
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:py-16">
        <article>
          <h1 className="text-3xl font-bold tracking-tight text-[color:var(--color-navy)] sm:text-4xl">{H1}</h1>
          <p className="mt-3 text-sm text-gray-500">
            Atualizado em <time dateTime={UPDATED_ON}>{UPDATED_ON_LABEL}</time>
          </p>
          <div className="mt-6 space-y-4">
            {INTRO.map((p) => (
              <p key={p} className="leading-relaxed text-gray-700">
                {p}
              </p>
            ))}
          </div>

          <section className="mt-12">
            <h2 className={H2}>O que conferir</h2>
            <div className="mt-6 space-y-4">
              {CRITERIA.map((c, i) => (
                <div key={c.title} className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                  <h3 className="text-lg font-bold text-[color:var(--color-navy)]">
                    {i + 1}. {c.title}
                  </h3>
                  <div className="mt-3 space-y-3">
                    {c.body.map((p) => (
                      <p key={p} className="leading-relaxed text-gray-700">
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-12">
            <h2 className={H2}>Perguntas para fazer antes de escolher</h2>
            <p className="mt-3 leading-relaxed text-gray-700">
              Vale para qualquer cardápio digital, o nosso incluído. Se a resposta não está na página de preços,
              pergunte antes de cadastrar o cardápio inteiro.
            </p>
            <ul className="mt-6 space-y-3">
              {CHECKLIST.map((q) => (
                <li key={q} className="flex gap-3 leading-relaxed text-gray-700">
                  <span aria-hidden="true" className="mt-1 h-4 w-4 flex-none rounded border-2 border-[color:var(--color-brand)]" />
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12">
            <h2 className={H2}>Quando o menulala serve e quando não serve</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[color:var(--color-brand-50)] p-5 sm:p-6">
                <h3 className="text-lg font-bold text-[color:var(--color-navy)]">O que ele faz</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-gray-700">
                  {MENULALA_FITS.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <h3 className="text-lg font-bold text-[color:var(--color-navy)]">O que ele não faz</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-gray-700">
                  {MENULALA_DOES_NOT.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-6 leading-relaxed text-gray-700">
              Se algum desses itens é essencial para você, escolha um sistema que tenha. Se não é, o menulala resolve o
              cardápio e o pedido no WhatsApp sem você mudar a rotina.
            </p>
          </section>

          <section className="mt-12 rounded-3xl bg-[color:var(--color-navy)] px-6 py-10 text-center text-white sm:px-10">
            <h2 className="text-2xl font-bold">Quer testar o menulala?</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/80">
              Grátis, sem cartão. Monte o cardápio pelo celular e receba o primeiro pedido no seu WhatsApp hoje.
            </p>
            <Link
              href="/signup"
              className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-[color:var(--color-navy)] hover:opacity-90"
            >
              Criar meu cardápio grátis
            </Link>
            <p className="mt-4 text-sm">
              <Link href="/pt-BR/pricing" className="text-white underline underline-offset-4">
                Ver os planos do menulala
              </Link>
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
