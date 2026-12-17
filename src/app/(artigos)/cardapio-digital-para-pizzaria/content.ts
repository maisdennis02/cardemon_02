import { PIZZA_EXAMPLE_MENU } from "@/lib/example-full-menus";
import { countItems } from "@/lib/menu";
import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { MENULALA_DOES_NOT, MENULALA_FITS } from "../cardapio-digital-gratis/content";
import type { GuideContent } from "../guide-article";

// Guide for pizzerias (2026-12-17). Product facts checked in the code that
// day: option prices add up (the cart never prices a half-and-half by the
// dearer flavour), groups enforce their min and max, a free note field.

const exampleItems = countItems(PIZZA_EXAMPLE_MENU.menu);
const brl = pricesFor("BRL");

export const GUIDE: GuideContent = {
  path: "/cardapio-digital-para-pizzaria",
  title: "Cardápio digital para pizzaria — menulala",
  description:
    "Como montar o cardápio da pizzaria com tamanho, borda recheada e meio a meio, e receber o pedido pronto no WhatsApp, com o total e sem taxa por pedido.",
  h1: "Cardápio digital para pizzaria: tamanho, borda, meio a meio e pedido no WhatsApp",
  breadcrumb: "Cardápio digital para pizzaria",
  publishedOn: "2026-12-17",
  updatedOn: "2026-12-17",
  updatedOnLabel: "17 de dezembro de 2026",
  intro: [
    "Sábado, oito da noite: o forno está cheio e o WhatsApp também.",
    "Cada cliente pede o cardápio, pergunta quanto é a grande, se dá para fazer meio calabresa, meio frango, quanto custa a borda de catupiry. Quem atende ainda confere o endereço e faz a conta.",
    "Um cardápio digital tira essa conversa do caminho quando cada pizza já traz as escolhas: o tamanho, a borda, os dois sabores do meio a meio. O cliente monta pelo link, e o pedido chega no seu WhatsApp escrito, com o total.",
  ],
  stepsTitle: "Como montar o cardápio de uma pizzaria",
  steps: [
    {
      title: "O tamanho como escolha obrigatória",
      body: [
        "Cadastre cada sabor uma vez e coloque o tamanho como escolha obrigatória: média e grande, com a diferença de preço.",
        "O cardápio fica com um item por sabor, e o cliente vê na hora quanto custa a grande.",
      ],
    },
    {
      title: "Borda recheada como opcional, com preço",
      body: [
        "Catupiry, cheddar, chocolate: a borda entra num grupo em que o cliente escolhe uma ou nenhuma, cada uma com o seu preço.",
      ],
    },
    {
      title: "O meio a meio como item próprio",
      body: [
        "Crie um item “Meio a meio” com o preço dele e duas escolhas obrigatórias: primeira metade e segunda metade, com todos os sabores.",
        "Uma limitação, para você saber antes: o menulala soma os preços das escolhas, ele não cobra sozinho pelo sabor mais caro. Por isso o meio a meio tem o seu próprio preço, e os sabores especiais entram nas metades com o acréscimo, que aparece do lado do sabor.",
      ],
    },
    {
      title: "Bebida de 2 litros com o sabor à escolha",
      body: [
        "O refrigerante de 2 litros vira um item, com a marca como escolha obrigatória. Na mensagem que chega, vem a bebida escolhida.",
      ],
    },
    {
      title: "“Bem assada” no campo de observação",
      body: [
        "No fim do pedido há um campo de observação. O “sem cebola” ou o “bem assada, por favor” chega junto na mensagem.",
      ],
    },
  ],
  example: {
    slug: PIZZA_EXAMPLE_MENU.slug,
    name: PIZZA_EXAMPLE_MENU.name,
    body: `O ${PIZZA_EXAMPLE_MENU.name} é um cardápio de exemplo, montado no menulala com pizzas em dois tamanhos, borda recheada, meio a meio, pizzas doces e bebidas, em ${exampleItems} itens. Abra no celular, monte um meio a meio e veja a mensagem que chegaria no WhatsApp da pizzaria.`,
  },
  fits: MENULALA_FITS,
  doesNot: MENULALA_DOES_NOT,
  faq: [
    {
      q: "Quanto custa um cardápio digital para pizzaria no menulala?",
      a: `Nada, até ${FREE_ITEM_LIMIT} itens. Tamanho, borda e sabores do meio a meio são opções dentro da pizza e não contam como itens: o exemplo desta página tem ${exampleItems}. Não há limite de pedidos nem taxa por pedido. Para mais itens, o Pro custa R$ ${brl.monthly} por mês.`,
    },
    {
      q: "O meio a meio cobra pelo sabor mais caro?",
      a: "Não automaticamente. O menulala soma o preço do item e o das escolhas. O jeito é dar um preço ao meio a meio e pôr o acréscimo dos sabores especiais nas metades, como no exemplo desta página.",
    },
    {
      q: "Como o pedido chega no meu WhatsApp?",
      a: "Como uma mensagem pronta no WhatsApp da pizzaria, comum ou Business: cada pizza com o tamanho, os sabores e a borda, a observação, o total, o nome do cliente e se é entrega ou retirada, com o endereço.",
    },
    {
      q: "Imprime o pedido na cozinha?",
      a: "Não. O pedido chega como mensagem no WhatsApp. Se a sua pizzaria depende de impressão automática, escolha um sistema que tenha.",
    },
    {
      q: "O cliente paga pelo cardápio?",
      a: "Não. O cliente paga como já paga hoje, no Pix, no cartão na entrega ou em dinheiro. O menulala não recebe pagamento online.",
    },
  ],
};
