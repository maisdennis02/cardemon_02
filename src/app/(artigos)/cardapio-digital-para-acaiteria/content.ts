import { ACAI_EXAMPLE_MENU } from "@/lib/example-full-menus";
import { countItems } from "@/lib/menu";
import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { MENULALA_DOES_NOT, MENULALA_FITS } from "../cardapio-digital-gratis/content";
import type { GuideContent } from "../guide-article";

// Guide for açaí shops (2026-12-16). Everything said about menulala is a
// product fact checked in the code that day: option groups with a minimum and
// a maximum (option-picker.tsx), options and total in the WhatsApp message
// (lib/order.ts), delivery or pickup with the address, an order note.
// Numbers come from lib/pricing.ts and from the example menu itself.

const exampleItems = countItems(ACAI_EXAMPLE_MENU.menu);
const brl = pricesFor("BRL");

export const GUIDE: GuideContent = {
  path: "/cardapio-digital-para-acaiteria",
  title: "Cardápio digital para açaíteria — menulala",
  description:
    "Como montar o cardápio da açaíteria com tamanhos, complementos grátis e adicionais pagos, e receber o pedido pronto no WhatsApp, sem taxa por pedido.",
  h1: "Cardápio digital para açaíteria: tamanhos, complementos e pedido no WhatsApp",
  breadcrumb: "Cardápio digital para açaíteria",
  publishedOn: "2026-12-16",
  updatedOn: "2026-12-16",
  updatedOnLabel: "16 de dezembro de 2026",
  intro: [
    "Pedido de açaí é o mais trabalhoso de receber pelo WhatsApp.",
    "O cliente pergunta os tamanhos. Depois pede a lista de complementos, escolhe quatro, troca um e pergunta quanto fica com Nutella. Quando o pedido fecha, já foram dez mensagens por um copo de 500 ml, e ainda falta o endereço.",
    "Um cardápio digital acaba com essa conversa quando monta o copo do jeito que a açaíteria vende: primeiro o tamanho, depois os complementos que já vêm no preço, depois os adicionais pagos. O cliente escolhe tudo pelo link, e o pedido chega no seu WhatsApp escrito, com o total.",
  ],
  stepsTitle: "Como montar o cardápio de uma açaíteria",
  steps: [
    {
      title: "O tamanho como escolha obrigatória",
      body: [
        "Cadastre o açaí uma vez só e coloque os tamanhos como escolha obrigatória: 300 ml, 500 ml, 700 ml, cada um com a diferença de preço.",
        "Assim o cardápio não fica com três itens quase iguais, e nenhum pedido chega sem o tamanho.",
      ],
    },
    {
      title: "Os complementos grátis, com limite",
      body: [
        "Os complementos que já vêm no preço entram como opção de R$ 0, com um máximo: “escolha até 4”.",
        "O cardápio não deixa o cliente marcar o quinto. Ninguém precisa conferir isso na conversa.",
      ],
    },
    {
      title: "Os adicionais pagos em um grupo separado",
      body: [
        "Nutella, morango, kiwi: o que se cobra à parte fica num grupo próprio, com o preço de cada um.",
        "O total do pedido já soma tamanho e adicionais. O cliente vê quanto vai pagar antes de enviar, e você não refaz a conta.",
      ],
    },
    {
      title: "Barcas, tigelas e cremes como itens",
      body: [
        "Barca para dois, barca família, creme de cupuaçu: cada um vira um item, com o que vem dentro na descrição.",
        "Nas barcas, escreva quantas pessoas servem.",
      ],
    },
    {
      title: "Uma foto do copo montado",
      body: [
        "Se você tiver foto, coloque no item. O cliente vê o tamanho de verdade antes de escolher.",
      ],
    },
  ],
  example: {
    slug: ACAI_EXAMPLE_MENU.slug,
    name: ACAI_EXAMPLE_MENU.name,
    body: `O ${ACAI_EXAMPLE_MENU.name} é um cardápio de exemplo, montado no menulala com tudo isso: tamanhos, até 4 complementos grátis, adicionais pagos, barcas e cremes, em ${exampleItems} itens. Abra no celular, monte um copo e veja a mensagem que chegaria no WhatsApp da açaíteria.`,
  },
  fits: MENULALA_FITS,
  doesNot: MENULALA_DOES_NOT,
  faq: [
    {
      q: "Quanto custa um cardápio digital para açaíteria no menulala?",
      a: `Nada, até ${FREE_ITEM_LIMIT} itens. Tamanhos, complementos e adicionais são opções dentro do item e não contam como itens: o exemplo desta página tem ${exampleItems}. Não há limite de pedidos nem taxa por pedido. Para mais itens, o Pro custa R$ ${brl.monthly} por mês.`,
    },
    {
      q: "Como o pedido chega no meu WhatsApp?",
      a: "Como uma mensagem pronta no WhatsApp da açaíteria, comum ou Business: cada copo com o tamanho, os complementos e os adicionais, o total, o nome do cliente e se é entrega ou retirada, com o endereço. Você só confirma.",
    },
    {
      q: "Dá para o cliente pedir sem um complemento ou com observação?",
      a: "Sim. No fim do pedido há um campo de observação, e ela chega junto na mensagem.",
    },
    {
      q: "O cliente paga pelo cardápio?",
      a: "Não. O cliente paga como já paga hoje, no Pix, no cartão na entrega ou em dinheiro. O menulala não recebe pagamento online.",
    },
    {
      q: "Preciso instalar algum aplicativo?",
      a: "Não, nem você nem o cliente. O cardápio é um link: coloque na bio do Instagram, no status e na mensagem de saudação do WhatsApp.",
    },
  ],
};
