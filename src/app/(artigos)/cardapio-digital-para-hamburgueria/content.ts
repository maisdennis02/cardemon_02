import { BURGER_EXAMPLE_MENU } from "@/lib/example-full-menus";
import { countItems } from "@/lib/menu";
import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { MENULALA_DOES_NOT, MENULALA_FITS } from "../cardapio-digital-gratis/content";
import type { GuideContent } from "../guide-article";

// Guide for burger places (2026-12-16). Same sourcing rule as the açaí guide:
// product facts checked in the code that day, numbers from lib/pricing.ts
// and from the example menu.

const exampleItems = countItems(BURGER_EXAMPLE_MENU.menu);
const brl = pricesFor("BRL");

export const GUIDE: GuideContent = {
  path: "/cardapio-digital-para-hamburgueria",
  title: "Cardápio digital para hamburgueria — menulala",
  description:
    "Como montar o cardápio da hamburgueria com ponto da carne, adicionais e combos, e receber o pedido pronto no WhatsApp, com o total e sem taxa por pedido.",
  h1: "Cardápio digital para hamburgueria: ponto, adicionais, combos e pedido no WhatsApp",
  breadcrumb: "Cardápio digital para hamburgueria",
  publishedOn: "2026-12-16",
  updatedOn: "2026-12-16",
  updatedOnLabel: "16 de dezembro de 2026",
  intro: [
    "Na sexta à noite, o WhatsApp da hamburgueria vira fila.",
    "Cada cliente pede o cardápio, pergunta se o duplo vem com dois queijos, quer bacon a mais, sem cebola, e no fim pergunta o total. Enquanto alguém responde, a chapa espera, e a mensagem de quem já ia pedir fica sem resposta.",
    "Um cardápio digital tira essa conversa do caminho quando cada lanche já traz as escolhas que a cozinha precisa saber: o ponto, o tamanho, os adicionais com preço. O cliente monta pelo link, e o pedido chega no seu WhatsApp escrito, com o total.",
  ],
  stepsTitle: "Como montar o cardápio de uma hamburgueria",
  steps: [
    {
      title: "O ponto da carne como escolha obrigatória",
      body: [
        "Coloque o ponto como escolha obrigatória, sem custo: ao ponto, bem passado, malpassado.",
        "O pedido não chega sem ele, e a cozinha não precisa perguntar.",
      ],
    },
    {
      title: "Simples ou duplo, no mesmo lanche",
      body: [
        "Em vez de cadastrar o mesmo burger duas vezes, cadastre uma e coloque o tamanho como escolha: simples, ou duplo com a diferença de preço.",
        "O cardápio fica mais curto, e o cliente vê na hora quanto custa a carne a mais.",
      ],
    },
    {
      title: "Adicionais com preço e com limite",
      body: [
        "Bacon, cheddar, ovo, cebola caramelizada: cada adicional com o seu preço, num grupo onde o cliente escolhe até quantos você quiser.",
        "O total do pedido já soma tudo, antes de o cliente enviar.",
      ],
    },
    {
      title: "Combos com a bebida à escolha",
      body: [
        "O combo vira um item com o preço do combo, e a bebida entra como escolha obrigatória: Coca-Cola, Guaraná ou Zero.",
        "Na mensagem que chega, o combo vem com a bebida escolhida.",
      ],
    },
    {
      title: "“Sem cebola” no campo de observação",
      body: [
        "Ninguém precisa de um botão para cada ingrediente. No fim do pedido há um campo de observação, e o “sem cebola, por favor” chega junto na mensagem.",
      ],
    },
  ],
  example: {
    slug: BURGER_EXAMPLE_MENU.slug,
    name: BURGER_EXAMPLE_MENU.name,
    body: `O ${BURGER_EXAMPLE_MENU.name} é um cardápio de exemplo, montado no menulala com ponto da carne, simples ou duplo, adicionais, combos com bebida e milkshake, em ${exampleItems} itens. Abra no celular, monte um lanche e veja a mensagem que chegaria no WhatsApp da hamburgueria.`,
  },
  fits: MENULALA_FITS,
  doesNot: MENULALA_DOES_NOT,
  faq: [
    {
      q: "Quanto custa um cardápio digital para hamburgueria no menulala?",
      a: `Nada, até ${FREE_ITEM_LIMIT} itens. Ponto, tamanho e adicionais são opções dentro do lanche e não contam como itens: o exemplo desta página tem ${exampleItems}. Não há limite de pedidos nem taxa por pedido. Para mais itens, o Pro custa R$ ${brl.monthly} por mês.`,
    },
    {
      q: "Como o pedido chega no meu WhatsApp?",
      a: "Como uma mensagem pronta no WhatsApp da hamburgueria, comum ou Business: cada lanche com o ponto, o tamanho e os adicionais, a observação, o total, o nome do cliente e se é entrega ou retirada, com o endereço.",
    },
    {
      q: "Imprime o pedido na cozinha?",
      a: "Não. O pedido chega como mensagem no WhatsApp. Se a sua cozinha depende de impressão automática, escolha um sistema que tenha.",
    },
    {
      q: "O cliente paga pelo cardápio?",
      a: "Não. O cliente paga como já paga hoje, no Pix, no cartão na entrega ou em dinheiro. O menulala não recebe pagamento online.",
    },
    {
      q: "Dá para usar o mesmo cardápio na mesa e no delivery?",
      a: "Sim. É o mesmo link. Para a mesa, o menulala gera um QR code para imprimir; no pedido, o cliente pode informar o número da mesa.",
    },
  ],
};
