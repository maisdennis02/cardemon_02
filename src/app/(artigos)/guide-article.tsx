import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { jsonLdScript } from "@/lib/json-ld";
import { OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { GUIDES } from "./guides";

// The shared shape of the Portuguese guides written for one kind of business
// or one question (2026-12-16): what to do, in steps, an example menu to open,
// what menulala does and does not do, and the questions people ask, also as
// FAQPage JSON-LD. Static like the rest of (artigos): nothing here reads the
// request. Owner's rule (29/11/2026): no competitor named anywhere.

export type GuideContent = {
  path: string;
  title: string;
  description: string;
  h1: string;
  breadcrumb: string;
  publishedOn: string;
  updatedOn: string;
  updatedOnLabel: string;
  intro: string[];
  stepsTitle: string;
  steps: { title: string; body: string[] }[];
  example?: { slug: string; name: string; body: string };
  fits: string[];
  doesNot: string[];
  faq: { q: string; a: string }[];
};

export function guideMetadata(g: GuideContent): Metadata {
  return {
    title: { absolute: g.title },
    description: g.description,
    alternates: { canonical: g.path },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: g.title,
      description: g.description,
      url: g.path,
      locale: "pt_BR",
      images: [{ ...OG_IMAGE, alt: g.title }],
      publishedTime: g.publishedOn,
      modifiedTime: g.updatedOn,
    },
    twitter: { card: "summary_large_image", title: g.title, description: g.description, images: [OG_IMAGE.url] },
  };
}

export function guideJsonLd(g: GuideContent, base: string) {
  const url = `${base}${g.path}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: g.h1,
      description: g.description,
      inLanguage: "pt-BR",
      datePublished: g.publishedOn,
      dateModified: g.updatedOn,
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
      "@type": "FAQPage",
      mainEntity: g.faq.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${base}/pt-BR` },
        { "@type": "ListItem", position: 2, name: g.breadcrumb, item: url },
      ],
    },
  ];
}

const H2 = "text-2xl font-bold text-[color:var(--color-navy)]";

export function GuideArticle({ guide: g }: { guide: GuideContent }) {
  const base = siteUrl();
  const others = GUIDES.filter((other) => other.path !== g.path);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {guideJsonLd(g, base).map((ld, i) => (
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
          <h1 className="text-3xl font-bold tracking-tight text-[color:var(--color-navy)] sm:text-4xl">{g.h1}</h1>
          <p className="mt-3 text-sm text-gray-500">
            Atualizado em <time dateTime={g.updatedOn}>{g.updatedOnLabel}</time>
          </p>
          <div className="mt-6 space-y-4">
            {g.intro.map((p) => (
              <p key={p} className="leading-relaxed text-gray-700">
                {p}
              </p>
            ))}
          </div>

          <section className="mt-12">
            <h2 className={H2}>{g.stepsTitle}</h2>
            <div className="mt-6 space-y-4">
              {g.steps.map((s, i) => (
                <div key={s.title} className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                  <h3 className="text-lg font-bold text-[color:var(--color-navy)]">
                    {i + 1}. {s.title}
                  </h3>
                  <div className="mt-3 space-y-3">
                    {s.body.map((p) => (
                      <p key={p} className="leading-relaxed text-gray-700">
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {g.example && (
            <section className="mt-12 rounded-2xl bg-[color:var(--color-brand-50)] p-5 sm:p-6">
              <h2 className={H2}>Veja um exemplo pronto</h2>
              <p className="mt-3 leading-relaxed text-gray-700">{g.example.body}</p>
              <Link
                href={`/m/${g.example.slug}`}
                className="mt-5 inline-block rounded-full bg-[color:var(--color-navy)] px-5 py-2.5 font-bold text-white hover:opacity-90"
              >
                Abrir o cardápio de exemplo: {g.example.name}
              </Link>
            </section>
          )}

          <section className="mt-12">
            <h2 className={H2}>O que o menulala faz e o que não faz</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[color:var(--color-brand-50)] p-5 sm:p-6">
                <h3 className="text-lg font-bold text-[color:var(--color-navy)]">O que ele faz</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-gray-700">
                  {g.fits.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <h3 className="text-lg font-bold text-[color:var(--color-navy)]">O que ele não faz</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-gray-700">
                  {g.doesNot.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="mt-12">
            <h2 className={H2}>Perguntas comuns</h2>
            <div className="mt-6 space-y-6">
              {g.faq.map(({ q, a }) => (
                <div key={q}>
                  <h3 className="text-lg font-bold text-[color:var(--color-navy)]">{q}</h3>
                  <p className="mt-2 leading-relaxed text-gray-700">{a}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-12 rounded-3xl bg-[color:var(--color-navy)] px-6 py-10 text-center text-white sm:px-10">
            <h2 className="text-2xl font-bold">Monte o seu agora</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/80">
              Grátis, sem cartão. Pelo celular, digitando ou falando o item e o preço.
            </p>
            <Link
              href="/signup"
              className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-[color:var(--color-navy)] hover:opacity-90"
            >
              Criar meu cardápio grátis
            </Link>
          </section>

          {others.length > 0 && (
            <nav aria-label="Outros guias" className="mt-12 border-t border-gray-100 pt-8">
              <h2 className="text-lg font-bold text-[color:var(--color-navy)]">Outros guias</h2>
              <ul className="mt-4 space-y-2">
                {others.map((o) => (
                  <li key={o.path}>
                    <Link href={o.path} className="text-[color:var(--color-brand)] underline underline-offset-4">
                      {o.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </article>
      </main>
    </div>
  );
}
