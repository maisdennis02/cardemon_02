import type { Metadata } from "next";
import "../globals.css";
import { getDictionary } from "@/i18n";
import { siteUrl } from "@/lib/site";
import { rootMetadata } from "@/lib/seo";
import { SiteDocument } from "@/components/site-document";

// Root layout of the Portuguese-only articles (PT_ONLY_PAGES in lib/seo.ts):
// one URL each, no translations. A fourth root layout, next to (main),
// (localized)/[locale] and m/[slug], so these pages render pt-BR whatever the
// visitor's Accept-Language says, and stay static (no cookies(), headers(),
// getLocale() or auth() anywhere below; locale-routes.test.tsx checks it).
// Links in the shared footer go to the /pt-BR versions of the legal pages.

export const revalidate = 86400;

const LOCALE = "pt-BR" as const;

export async function generateMetadata(): Promise<Metadata> {
  return rootMetadata({ base: siteUrl(), locale: LOCALE, t: await getDictionary(LOCALE) });
}

export default async function ArticlesRootLayout({ children }: { children: React.ReactNode }) {
  const dictionary = await getDictionary(LOCALE);
  return (
    <SiteDocument locale={LOCALE} dictionary={dictionary} pathPrefix="/pt-BR">
      {children}
    </SiteDocument>
  );
}
