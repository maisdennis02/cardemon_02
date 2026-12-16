import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { MENULALA_DOES_NOT, MENULALA_FITS } from "../cardapio-digital-gratis/content";
import type { GuideContent } from "../guide-article";

// Guide: taking orders on WhatsApp without paying commission (2026-12-16).
// Owner's rule (29/11/2026): no delivery app or menu product is named — the
// page says "aplicativo de delivery". The commission sum is a labelled
// example with round numbers, not a rate any company charges.

const brl = pricesFor("BRL");

export const GUIDE: GuideContent = {
  path: "/pedidos-pelo-whatsapp-sem-comissao",
  title: "Pedidos pelo WhatsApp sem comissão — menulala",
  description:
    "Como fazer o cliente pedir direto no WhatsApp do restaurante, sem comissão de aplicativo: cardápio com link, onde divulgar e o que dizer a quem já compra.",
  h1: "Como receber pedidos pelo WhatsApp sem pagar comissão",
  breadcrumb: "Pedidos pelo WhatsApp sem comissão",
  publishedOn: "2026-12-16",
  updatedOn: "2026-12-16",
  updatedOnLabel: "16 de dezembro de 2026",
  intro: [
    "Todo pedido que chega pelo aplicativo de delivery deixa uma parte lá.",
    "Uma conta de exemplo, com números redondos: com comissão de 20% e R$ 10.000 vendidos no mês pelo aplicativo, R$ 2.000 ficam com ele. Se metade desses clientes pedisse direto no seu WhatsApp, R$ 1.000 ficariam com você todo mês.",
    "Você não precisa sair do aplicativo para isso. Ele traz cliente novo, e isso tem valor. O que dá para mudar é onde o cliente pede da segunda vez em diante.",
  ],
  stepsTitle: "Como levar o cliente a pedir direto",
  steps: [
    {
      title: "Tenha um cardápio com link",
      body: [
        "Foto do cardápio no WhatsApp e PDF não deixam o cliente montar o pedido: ele lê, volta à conversa e digita tudo.",
        "Com um cardápio digital, o cliente escolhe os itens pelo link e o pedido chega no seu WhatsApp escrito, com o total. Para ele, é tão fácil quanto no aplicativo.",
      ],
    },
    {
      title: "Coloque o link onde o cliente já olha",
      body: [
        "Na bio do Instagram, no status do WhatsApp e na mensagem de saudação do WhatsApp Business, que responde sozinha quando alguém escreve.",
        "Quem pedia “me manda o cardápio” passa a receber o link na primeira mensagem.",
      ],
    },
    {
      title: "Mande o convite junto com o pedido do aplicativo",
      body: [
        "Um bilhete ou adesivo na embalagem, com o QR code do cardápio: “Da próxima vez, peça direto pelo nosso WhatsApp.”",
        "É o único momento em que você fala com o cliente do aplicativo, e ele está com a sua comida na mão.",
      ],
    },
    {
      title: "Dê um motivo para pedir direto",
      body: [
        "Sem a comissão, sobra margem para um agrado: um preço um pouco menor, a taxa de entrega por sua conta, um brinde no primeiro pedido direto. O que você oferece é decisão sua; o cardápio só precisa mostrar.",
      ],
    },
    {
      title: "Responda rápido quem pediu direto",
      body: [
        "O cliente troca o aplicativo pelo seu WhatsApp se for atendido tão rápido quanto lá. Como o pedido chega pronto, com itens, total e endereço, a resposta é só confirmar.",
      ],
    },
  ],
  fits: MENULALA_FITS,
  doesNot: MENULALA_DOES_NOT,
  faq: [
    {
      q: "Preciso sair do aplicativo de delivery?",
      a: "Não. Dá para ficar nos dois: o aplicativo traz cliente novo, e o pedido direto é para quem já conhece você e quer pedir de novo.",
    },
    {
      q: "Quanto custa receber pedidos pelo WhatsApp com o menulala?",
      a: `Nada, até ${FREE_ITEM_LIMIT} itens no cardápio, sem limite de pedidos e sem taxa por pedido. Para mais itens, o Pro custa R$ ${brl.monthly} por mês, também sem taxa por pedido.`,
    },
    {
      q: "Funciona com o WhatsApp comum ou só com o Business?",
      a: "Com os dois. O pedido chega como uma mensagem normal, no número que você cadastrar.",
    },
    {
      q: "E o pagamento?",
      a: "O cliente paga como você combinar: Pix, cartão na entrega ou dinheiro. O menulala não recebe pagamento online, então também não fica com nenhuma parte do valor.",
    },
    {
      q: "E a entrega?",
      a: "Fica com você, como já é hoje no WhatsApp. O pedido chega com o endereço; o menulala não calcula frete nem gerencia entregadores.",
    },
  ],
};
