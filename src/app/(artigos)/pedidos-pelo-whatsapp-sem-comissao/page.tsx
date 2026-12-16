import { GuideArticle, guideMetadata } from "../guide-article";
import { GUIDE } from "./content";

// /pedidos-pelo-whatsapp-sem-comissao — Portuguese only (PT_ONLY_PAGES in lib/seo.ts). Static.

export const metadata = guideMetadata(GUIDE);

export default function Page() {
  return <GuideArticle guide={GUIDE} />;
}
