import { GuideArticle, guideMetadata } from "../guide-article";
import { GUIDE } from "./content";

// /cardapio-digital-para-hamburgueria — Portuguese only (PT_ONLY_PAGES in lib/seo.ts). Static.

export const metadata = guideMetadata(GUIDE);

export default function Page() {
  return <GuideArticle guide={GUIDE} />;
}
