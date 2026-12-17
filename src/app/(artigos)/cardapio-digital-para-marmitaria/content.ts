import { MARMITA_EXAMPLE_MENU } from "@/lib/example-full-menus";
import { countItems } from "@/lib/menu";
import { FREE_ITEM_LIMIT, pricesFor } from "@/lib/pricing";
import { MENULALA_DOES_NOT, MENULALA_FITS } from "../cardapio-digital-gratis/content";
import type { GuideContent } from "../guide-article";

// Guide for lunch-box places (2026-12-17). Product facts checked in the code
// that day: an edit shows on the same link as soon as it is saved
// (revalidateMenu), there is no "sold out" switch, the opening hours show
// under the name, the cart asks delivery or pickup with the address.

const exampleItems = countItems(MARMITA_EXAMPLE_MENU.menu);
const brl = pricesFor("BRL");

export const GUIDE: GuideContent = {
  path: "/cardapio-digital-para-marmitaria",
  title: "Cardápio digital para marmitaria — menulala",
  description:
    "Como montar o cardápio da marmitaria com tamanho, mistura e guarnições, trocar o prato do dia no mesmo link e receber o pedido pronto no WhatsApp.",
  h1: "Cardápio digital para marmitaria: tamanho, mistura, prato do dia e pedido no WhatsApp",
  breadcrumb: "Cardápio digital para marmitaria",
  publishedOn: "2026-12-17",
  updatedOn: "2026-12-17",
  updatedOnLabel: "17 de dezembro de 2026",
  intro: [
    "Às dez e meia, o WhatsApp da marmitaria começa a tocar.",
    "Um quer saber qual é a mistura de hoje. Outro pergunta o preço da grande. O terceiro já pediu, mas esqueceu de mandar o endereço. E tudo isso cai na mesma hora em que a comida está saindo.",
    "Um cardápio digital resolve a parte repetida: o cliente vê a mistura do dia, escolhe o tamanho e as guarnições, põe o endereço, e o pedido chega no seu WhatsApp escrito, com o total.",
  ],
  stepsTitle: "Como montar o cardápio de uma marmitaria",
  steps: [
    {
      title: "A marmita como um item, com tamanho e mistura obrigatórios",
      body: [
        "Cadastre a marmita uma vez só e coloque o tamanho como escolha obrigatória: pequena, média e grande, cada uma com a diferença de preço.",
        "A mistura entra do mesmo jeito: frango, bife, peixe. Se uma custa mais, o acréscimo aparece do lado, e o total já soma.",
      ],
    },
    {
      title: "Guarnições com limite",
      body: [
        "Farofa, salada, purê, macarrão: coloque num grupo em que o cliente escolhe até duas, ou quantas você servir.",
        "Quando ele marca o limite, as outras ficam bloqueadas. Ninguém pede cinco guarnições numa marmita de duas.",
      ],
    },
    {
      title: "O prato do dia, trocado no mesmo link",
      body: [
        "Mudou a mistura? Edite o item no painel e salve. O link continua o mesmo e já mostra o cardápio novo, sem mandar imagem nova para ninguém.",
        "Para os pratos fixos da semana, ponha o dia no nome: “Feijoada (quarta e sábado)”.",
      ],
    },
    {
      title: "Acabou a mistura? Tire do cardápio",
      body: [
        "O menulala não tem um botão de “esgotado”. Quando um prato acabar, tire do cardápio e salve; ele some do link na hora.",
      ],
    },
    {
      title: "Mande o link uma vez",
      body: [
        "Ponha o link na mensagem de saudação do WhatsApp Business e na bio do Instagram. Quem pergunta o cardápio recebe o link em vez de uma foto.",
        "O horário de funcionamento aparece embaixo do nome, e o cliente escolhe entrega, com o endereço, ou retirada.",
      ],
    },
  ],
  example: {
    slug: MARMITA_EXAMPLE_MENU.slug,
    name: MARMITA_EXAMPLE_MENU.name,
    body: `A ${MARMITA_EXAMPLE_MENU.name} é um cardápio de exemplo, montado no menulala com a marmita do dia em três tamanhos, a mistura, as guarnições e os pratos da semana, em ${exampleItems} itens. Abra no celular, monte uma marmita e veja a mensagem que chegaria no WhatsApp.`,
  },
  fits: MENULALA_FITS,
  doesNot: MENULALA_DOES_NOT,
  faq: [
    {
      q: "Quanto custa um cardápio digital para marmitaria no menulala?",
      a: `Nada, até ${FREE_ITEM_LIMIT} itens. Tamanho, mistura e guarnições são opções dentro da marmita e não contam como itens: o exemplo desta página tem ${exampleItems}. Não há limite de pedidos nem taxa por pedido. Para mais itens, o Pro custa R$ ${brl.monthly} por mês.`,
    },
    {
      q: "Preciso mandar o cardápio de novo todo dia?",
      a: "Não. O link é sempre o mesmo. Você troca o prato no painel, salva, e quem abrir o link já vê o cardápio do dia.",
    },
    {
      q: "Como o pedido chega no meu WhatsApp?",
      a: "Como uma mensagem pronta no WhatsApp da marmitaria, comum ou Business: cada marmita com o tamanho, a mistura e as guarnições, a observação, o total, o nome do cliente e se é entrega ou retirada, com o endereço.",
    },
    {
      q: "O menulala calcula a taxa de entrega?",
      a: "Não. A taxa de entrega você combina com o cliente na conversa, como faz hoje.",
    },
    {
      q: "O cliente paga pelo cardápio?",
      a: "Não. O cliente paga como já paga hoje, no Pix, no cartão na entrega ou em dinheiro. O menulala não recebe pagamento online.",
    },
  ],
};
