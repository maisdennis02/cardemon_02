import { FREE_IMAGE_LIMIT, FREE_ITEM_LIMIT, PRO_IMAGE_LIMIT, pricesFor } from "@/lib/pricing";

// Guide: how to choose a free digital menu. Owner's rule (29/11/2026): no
// competitor is named anywhere a person or a crawler can see — page, title,
// description, JSON-LD, llms.txt — and no hidden text. The criteria speak in
// generic ranges, never a name or a number that points at one company.
//
// Everything said about menulala is computed from lib/pricing.ts or states
// what the product does today, so the page cannot disagree with /pricing.

export const UPDATED_ON = "2026-11-29";
export const UPDATED_ON_LABEL = "29 de novembro de 2026";

const brl = pricesFor("BRL");

export const TITLE = "Como escolher um cardápio digital grátis — menulala";
export const DESCRIPTION =
  "Limite de itens e de pedidos, taxa por pedido, WhatsApp ou impressora, pagamento online, frete: o que conferir antes de escolher um cardápio digital grátis.";
export const H1 = "Como escolher um cardápio digital grátis para o seu restaurante";

export const INTRO = [
  "Quase todo cardápio digital diz que é grátis. O que muda é o que vem dentro do grátis: quantos itens cabem, quantos pedidos por mês, se cobra alguma coisa por pedido, para onde o pedido vai. Duas ofertas “grátis” podem ter custos bem diferentes no fim do mês.",
  "Abaixo estão os pontos que valem conferir em qualquer opção, com o que perguntar em cada um. Quem escreve é a equipe do menulala, então no fim dizemos também quando o menulala serve e quando não serve.",
];

export type Criterion = { title: string; body: string[] };

export const CRITERIA: Criterion[] = [
  {
    title: "Limite de itens",
    body: [
      "Muitos planos grátis limitam quantos produtos você pode cadastrar. Há planos que param em 10 itens, e outros que deixam 20 ou mais. Também é comum limitarem as categorias (lanches, bebidas, sobremesas).",
      "Conte o seu cardápio antes, com as bebidas e os adicionais. Se ele não cabe no grátis, o que importa é o preço do primeiro plano pago.",
    ],
  },
  {
    title: "Limite de pedidos por mês",
    body: [
      "Alguns planos grátis têm um teto de pedidos por mês. Passou do teto, ou o cardápio para de receber pedidos, ou cada pedido a mais é cobrado.",
      "Faça a conta com o seu movimento de um mês bom, não de um mês fraco: um teto que parece folgado em janeiro pode apertar em dezembro.",
    ],
  },
  {
    title: "Taxa por pedido ou comissão",
    body: [
      "Os aplicativos de delivery cobram uma porcentagem de cada venda. Um cardápio digital próprio, em geral, não cobra comissão, mas há planos grátis que cobram um valor fixo por pedido acima de um teto mensal, e há os que cobram uma porcentagem só quando o cliente paga online.",
      "Pergunte direto: “se eu vender 300 pedidos neste mês, quanto eu pago?”",
    ],
  },
  {
    title: "Para onde vai o pedido",
    body: [
      "Existem dois jeitos. No primeiro, o pedido chega como mensagem no WhatsApp do restaurante, já com os itens e o total: você não instala nada, mas alguém precisa olhar o celular. No segundo, o pedido cai num sistema, no computador ou num aplicativo, e de lá vai para a cozinha.",
      "Se hoje você já atende pelo WhatsApp, o primeiro jeito muda pouco a rotina. Se a cozinha recebe muitos pedidos ao mesmo tempo, o segundo organiza melhor.",
    ],
  },
  {
    title: "Pagamento online",
    body: [
      "Alguns cardápios deixam o cliente pagar com Pix ou cartão na hora do pedido, e o pedido já chega pago. Isso costuma ter uma taxa sobre o valor pago, e às vezes só existe nos planos pagos.",
      "Se a maioria dos seus clientes paga na entrega ou no balcão, talvez você não precise disso agora.",
    ],
  },
  {
    title: "Impressão na cozinha",
    body: [
      "Há sistemas que imprimem o pedido sozinhos na cozinha, com as observações. Para isso, normalmente o pedido precisa cair num computador ou num aplicativo ligado à impressora, e não no WhatsApp.",
      "Se hoje alguém copia o pedido à mão para a cozinha, vale ver se a impressão entra no plano grátis ou só no pago.",
    ],
  },
  {
    title: "Cálculo do frete",
    body: [
      "Alguns cardápios calculam a taxa de entrega sozinhos, por bairro, por distância ou por CEP, e mostram o total com frete para o cliente. Outros deixam isso para você combinar na conversa.",
      "Se você entrega em muitos bairros com preços diferentes, esse recurso evita discussão sobre o valor.",
    ],
  },
  {
    title: "Integração com app de delivery",
    body: [
      "Se você também vende por aplicativo de delivery, há sistemas que juntam os pedidos do app e os do cardápio próprio na mesma tela, e há os que importam o cardápio que você já cadastrou lá. Outros só põem um botão que leva o cliente para a sua loja no aplicativo.",
      "Juntar os pedidos ajuda quem tem muito volume nos dois canais. Para quem usa o app só de vez em quando, um botão costuma bastar.",
    ],
  },
  {
    title: "Quanto custa o primeiro plano pago",
    body: [
      "O grátis é a porta de entrada; quando o restaurante cresce, a conta é o plano pago. Os primeiros planos pagos de cardápio digital vão de pouco menos de R$ 30 a mais de R$ 100 por mês, e alguns só dão preço depois de falar com um vendedor.",
      "Veja o que o primeiro plano pago libera (itens, pedidos, impressão, pagamento) e se dá para cancelar quando quiser.",
    ],
  },
];

export const CHECKLIST: string[] = [
  "Quantos itens e categorias cabem no plano grátis?",
  "Tem limite de pedidos por mês? O que acontece quando passa dele?",
  "Cobra alguma coisa por pedido, fixa ou em porcentagem?",
  "O pedido chega no meu WhatsApp ou num sistema? Preciso de computador?",
  "Dá para receber pago (Pix ou cartão)? Com qual taxa?",
  "Imprime o pedido na cozinha? Em qual plano?",
  "Calcula o frete por bairro ou distância?",
  "Quanto custa o primeiro plano pago, e posso cancelar quando quiser?",
  "O plano grátis expira, ou é grátis para sempre?",
];

// Facts about menulala only, each checkable on the product or in
// lib/pricing.ts. No comparison ("único", "melhor", "os outros não").
export const MENULALA_FITS: string[] = [
  "No plano grátis, os pedidos não têm limite por mês e não há taxa por pedido.",
  "O pedido chega pronto no WhatsApp do restaurante, comum ou Business, com itens, total, nome e entrega ou retirada.",
  `Você monta pelo celular, digitando ou falando o item e o preço, ou manda a foto do cardápio que já tem. O grátis vai até ${FREE_ITEM_LIMIT} itens ou ${FREE_IMAGE_LIMIT} fotos.`,
  `O Pro custa R$ ${brl.monthly} por mês (ou R$ ${brl.annualTotal} por ano), com itens ilimitados ou até ${PRO_IMAGE_LIMIT} fotos.`,
  "No painel, você vê quantas pessoas abriram o cardápio e clicaram no WhatsApp, no Instagram e no delivery.",
];

export const MENULALA_DOES_NOT: string[] = [
  "Não recebe pagamento online: o cliente paga como já paga hoje, na entrega ou no balcão.",
  "Não imprime o pedido na cozinha: ele chega como mensagem no WhatsApp.",
  "Não calcula frete: a taxa de entrega você combina com o cliente.",
  "Não é PDV, não controla estoque e não gerencia entregadores.",
  "Não junta os pedidos dos aplicativos de delivery: põe um botão para a sua loja no aplicativo.",
];
