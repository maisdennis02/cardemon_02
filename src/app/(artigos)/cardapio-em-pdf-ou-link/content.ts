import { FULL_EXAMPLE_MENUS } from "@/lib/example-full-menus";
import { FREE_IMAGE_LIMIT, FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { MENULALA_DOES_NOT, MENULALA_FITS } from "../cardapio-digital-gratis/content";
import type { GuideContent } from "../guide-article";

// Guide for one question, PDF or link (2026-12-17). Product facts checked in
// the code that day: a text menu prints, or saves as PDF or JPG, from the
// menu itself on any plan (src/app/m/[slug]/print); "Colar lista" turns one
// line per item, price at the end, into items; a photo menu shows the pages
// you already have, without a cart.

const brl = pricesFor("BRL");
const example = FULL_EXAMPLE_MENUS["pt-BR"];

export const GUIDE: GuideContent = {
  path: "/cardapio-em-pdf-ou-link",
  title: "Cardápio em PDF ou link: qual mandar no WhatsApp — menulala",
  description:
    "O que muda para o cliente entre receber o cardápio em PDF e em link, quando o PDF ainda serve, e como passar o cardápio para link sem digitar tudo de novo.",
  h1: "Cardápio em PDF ou link: qual mandar no WhatsApp",
  breadcrumb: "Cardápio em PDF ou link",
  publishedOn: "2026-12-17",
  updatedOn: "2026-12-17",
  updatedOnLabel: "17 de dezembro de 2026",
  intro: [
    "“Me manda o cardápio?” Você manda o PDF.",
    "O cliente baixa o arquivo, dá zoom para ler o preço, volta para a conversa e digita o pedido. Você confere item por item, faz a conta e pergunta o endereço. E aquele PDF de três meses atrás, com o preço antigo, continua rodando nos grupos.",
    "Não é que o PDF seja ruim. Ele só serve melhor para outra coisa.",
  ],
  stepsTitle: "PDF ou link: o que muda, e quando usar cada um",
  steps: [
    {
      title: "O que o cliente faz com um PDF",
      body: [
        "Baixa, abre, dá zoom. Para pedir, ele volta para o WhatsApp e escreve o pedido de memória, e quem atende confere e soma.",
        "E cada PDF enviado fica no celular de quem recebeu. Quando o preço muda, os antigos continuam por aí.",
      ],
    },
    {
      title: "O que muda com um link",
      body: [
        "O link abre no navegador, sem baixar nada, e o texto já vem no tamanho da tela.",
        "Quando você muda um preço, muda no mesmo link: quem abrir amanhã vê o preço novo. E num cardápio com carrinho, o cliente escolhe os itens e o pedido chega no seu WhatsApp escrito, com o total.",
      ],
    },
    {
      title: "Quando o PDF ainda serve",
      body: [
        "No papel: no balcão, no mural, na mesa, no panfleto. Ali o cliente lê, não pede pelo celular.",
        "No menulala você não precisa escolher. O mesmo cardápio do link sai pronto para imprimir, ou para salvar em PDF ou em imagem, e muda junto quando você muda o link.",
      ],
    },
    {
      title: "Passar o PDF para link sem digitar tudo de novo",
      body: [
        "Se o seu PDF tem texto, copie a lista de itens e cole no menulala: uma linha por item, com o preço no fim, e cada linha vira um item do cardápio. A linha sem preço antes dos itens vira o título da seção.",
        `Se o cardápio é uma arte, você pode subir as páginas como imagens: o cliente desliza por elas no celular, com o botão do WhatsApp. São ${FREE_IMAGE_LIMIT} imagens no grátis, e esse formato não tem carrinho.`,
      ],
    },
  ],
  example: {
    slug: example.slug,
    name: "Seu Restaurante",
    body: "O “Seu Restaurante” é um cardápio de exemplo, em link, montado no menulala. Abra no celular, ponha dois itens no carrinho e veja a mensagem que chegaria no WhatsApp do restaurante. É isso que o PDF não faz.",
  },
  fits: MENULALA_FITS,
  doesNot: MENULALA_DOES_NOT,
  faq: [
    {
      q: "Quanto custa transformar o cardápio em link no menulala?",
      a: `Nada, até ${FREE_ITEM_LIMIT} itens ou ${FREE_IMAGE_LIMIT} imagens. Não há limite de pedidos nem taxa por pedido. Para mais itens, o Pro custa R$ ${brl.monthly} por mês.`,
    },
    {
      q: "Ainda consigo imprimir o cardápio?",
      a: "Sim. O cardápio em texto sai pronto para imprimir, ou para salvar em PDF ou em imagem (JPG), com os mesmos itens e preços do link.",
    },
    {
      q: "O cliente precisa baixar aplicativo?",
      a: "Não. O link abre no navegador do celular, em um endereço como menulala.com/m/nome-do-restaurante.",
    },
    {
      q: "Dá para usar o PDF que eu já tenho?",
      a: `Dá. Se ele tem texto, copie e cole a lista, e cada linha vira um item. Se é uma arte, suba as páginas como imagens (${FREE_IMAGE_LIMIT} no grátis); nesse formato o cliente vê o cardápio e chama no WhatsApp, mas não monta o pedido no carrinho.`,
    },
    {
      q: "O cliente paga pelo cardápio?",
      a: "Não. O cliente paga como já paga hoje, no Pix, no cartão na entrega ou em dinheiro. O menulala não recebe pagamento online.",
    },
  ],
};
