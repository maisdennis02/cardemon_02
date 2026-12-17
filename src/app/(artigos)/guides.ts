// Every Portuguese guide, for the "Outros guias" links at the bottom of each
// one: crawlers (and the AI search that reads them) find each page from the
// others. Keep it in step with PT_ONLY_PAGES in lib/seo.ts (guides.test.ts).
export const GUIDES: { path: string; label: string }[] = [
  { path: "/cardapio-digital-gratis", label: "Como escolher um cardápio digital grátis" },
  { path: "/cardapio-digital-para-acaiteria", label: "Cardápio digital para açaíteria" },
  { path: "/cardapio-digital-para-hamburgueria", label: "Cardápio digital para hamburgueria" },
  { path: "/cardapio-digital-para-marmitaria", label: "Cardápio digital para marmitaria" },
  { path: "/cardapio-digital-para-pizzaria", label: "Cardápio digital para pizzaria" },
  { path: "/pedidos-pelo-whatsapp-sem-comissao", label: "Como receber pedidos pelo WhatsApp sem comissão" },
  { path: "/cardapio-em-pdf-ou-link", label: "Cardápio em PDF ou link: qual mandar no WhatsApp" },
];
