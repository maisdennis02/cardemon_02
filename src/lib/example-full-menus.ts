// The whole menus behind the three "your restaurant" examples — where a
// visitor lands from the landing's "see the full menu", and the link we send
// to leads. They have to read like a real place: sections, a description on
// every item, local prices, a logo, a colour and a background. The landing's
// phone mock-up keeps its own five-item LANDING_DEMO, which has to fit the
// drawing. Each stays within FREE_ITEM_LIMIT, so it shows what the free plan
// builds.
//
// Logos live in public/demo-menus/<slug>/logo.svg. Owners can only set
// Blob-hosted logos, so the menu page reads these themes with
// readExampleMenuTheme (src/lib/menu.ts), never with readMenuTheme.

import type { Locale } from "@/i18n/config";
import type { Menu, MenuTheme, OptionGroup } from "@/lib/menu";

type ExampleItem = [name: string, priceCents: number, description: string, groups?: OptionGroup[]];

// An option group from [name, extra price] pairs. Required = pick exactly one
// (min 1, max 1); extras = pick none up to `max`. Option ids are prefixed with
// the group id because they must be unique across the whole item.
const group = (id: string, title: string, min: number, max: number, options: [string, number][]): OptionGroup => ({
  id,
  title,
  min,
  max,
  options: options.map(([name, priceCents], i) => ({ id: `${id}-${i}`, name, priceCents })),
});

const exampleMenu = (sections: [string, ExampleItem[]][]): Menu => ({
  v: 1,
  sections: sections.map(([title, items], s) => ({
    id: `s${s}`,
    title,
    items: items.map(([name, priceCents, description, groups], i) => ({
      id: `s${s}i${i}`,
      name,
      priceCents,
      description,
      ...(groups && { groups }),
    })),
  })),
});

const theme = (slug: string, color: string, background: MenuTheme["background"]): MenuTheme => ({
  color,
  headerStyle: "band",
  background,
  logoUrl: `/demo-menus/${slug}/logo.svg`,
});

// The menu the owner opens on his own phone when he visits a restaurant in
// person (2026-11-15): a beach kiosk like the places he walks into, filled up
// to the free plan's limit so it shows everything a free menu can hold. It is
// an example like the others — labelled, noindex, cart in demo mode — and the
// Portuguese landing links to it under the customers, as the built example
// (src/lib/landing-showcase.ts, since 2026-11-29).
export const VISIT_DEMO_MENU: { slug: string; name: string; menu: Menu; theme: MenuTheme } = {
  slug: "quiosque-beira-mar",
  name: "Quiosque Beira-Mar",
  theme: theme("quiosque-beira-mar", "#0e7490", "doodles"),
  menu: exampleMenu([
    [
      "Porções",
      [
        [
          "Isca de peixe",
          4490,
          "Pescada empanada e frita na hora, com limão e molho tártaro.",
          [
            group("tamanho", "Tamanho", 1, 1, [["Meia porção (250 g)", 0], ["Porção inteira (500 g)", 2500]]),
            group("molhos", "Molho extra", 0, 3, [["Tártaro", 300], ["Rosé", 300], ["Pimenta da casa", 200]]),
          ],
        ],
        ["Camarão empanado", 7990, "400 g de camarão crocante, com limão e molho rosé. Serve duas pessoas."],
        ["Lula à dorê", 6490, "Anéis de lula empanados, macios por dentro, com molho tártaro."],
        ["Batata frita", 3290, "500 g, sequinha e crocante. Serve três pessoas."],
        ["Mandioca frita", 2990, "500 g de mandioca cozida e frita, com manteiga de garrafa."],
      ],
    ],
    [
      "Pratos",
      [
        ["Peixe frito inteiro", 11990, "Pescada inteira frita, com arroz, pirão, salada e batata frita. Serve duas pessoas."],
        ["Moqueca de peixe", 13990, "Cação no leite de coco e dendê, com arroz e pirão. Serve duas pessoas."],
        ["Camarão alho e óleo", 8990, "Camarão salteado no alho, com arroz e batata frita."],
        ["Prato feito de peixe", 3990, "Filé de peixe grelhado, arroz, feijão, salada e fritas. Individual."],
      ],
    ],
    [
      "Lanches e pastéis",
      [
        ["X-Salada", 2490, "Hambúrguer de 150 g, queijo, alface, tomate e maionese da casa."],
        ["X-Bacon", 2890, "Hambúrguer de 150 g, queijo, bacon crocante e maionese da casa."],
        ["Pastel de camarão", 1690, "Massa fina e bem recheado, frito na hora."],
        ["Pastel de queijo", 1290, "Muçarela derretida, frito na hora."],
      ],
    ],
    [
      "Bebidas",
      [
        ["Água de coco", 1000, "Coco verde gelado, aberto na hora."],
        [
          "Caipirinha",
          2290,
          "Copo de 400 ml, com fruta fresca.",
          [
            group("fruta", "Fruta", 1, 1, [["Limão", 0], ["Maracujá", 0], ["Morango", 0]]),
            group("base", "Feita com", 1, 1, [["Cachaça", 0], ["Vodca", 500], ["Saquê", 700]]),
          ],
        ],
        ["Cerveja long neck", 1290, "355 ml, trincando de gelada."],
        ["Refrigerante lata", 790, "350 ml. Coca-Cola, Guaraná ou Sprite."],
        [
          "Suco natural",
          1290,
          "Feito na hora. Copo de 400 ml.",
          [group("sabor", "Sabor", 1, 1, [["Laranja", 0], ["Abacaxi", 0], ["Maracujá", 0]])],
        ],
      ],
    ],
    [
      "Sobremesas",
      [
        [
          "Açaí na tigela",
          1990,
          "Açaí batido na hora, com banana e granola.",
          [
            group("tigela", "Tamanho", 1, 1, [["300 ml", 0], ["500 ml", 800]]),
            group("extras", "Acrescente", 0, 3, [["Leite condensado", 200], ["Leite em pó", 200], ["Morango", 300]]),
          ],
        ],
        ["Pudim de leite", 1290, "Fatia do pudim da casa, com calda de caramelo."],
      ],
    ],
  ]),
};

// One example per kind of business, for the Portuguese articles written for
// that kind of business (src/app/(artigos), 2026-12-16): an açaí shop and a
// burger place, each built the way that business sells — the açaí by cup
// size with toppings as options, the burger with doneness and extras. Same
// rules as the others: labelled, noindex, within the free plan. The slugs
// were checked free in production (404) on 2026-12-16.
export type NicheExampleMenu = { slug: string; name: string; menu: Menu; theme: MenuTheme };

export const ACAI_EXAMPLE_MENU: NicheExampleMenu = {
  slug: "acai-da-lagoa",
  name: "Açaí da Lagoa",
  theme: theme("acai-da-lagoa", "#5b2a86", "dots"),
  menu: exampleMenu([
    [
      "Açaí no copo",
      [
        [
          "Açaí tradicional",
          1400,
          "Açaí batido na hora. Escolha o tamanho e até 4 complementos grátis.",
          [
            group("tamanho", "Tamanho", 1, 1, [["300 ml", 0], ["500 ml", 600], ["700 ml", 1100]]),
            group("gratis", "Complementos grátis", 0, 4, [
              ["Granola", 0],
              ["Banana", 0],
              ["Leite em pó", 0],
              ["Paçoca", 0],
              ["Leite condensado", 0],
              ["Confete", 0],
            ]),
            group("adicionais", "Adicionais", 0, 3, [["Morango", 300], ["Nutella", 500], ["Kiwi", 300]]),
          ],
        ],
        [
          "Açaí no copo da casa",
          2400,
          "500 ml em camadas: açaí, creme de ninho, morango e leite condensado.",
        ],
        ["Açaí zero açúcar", 1800, "Açaí puro, sem xarope, com banana e granola. 400 ml."],
        ["Copo da criança", 1000, "200 ml de açaí com confete e leite condensado."],
      ],
    ],
    [
      "Tigelas e barcas",
      [
        ["Tigela de açaí", 2600, "500 ml de açaí com banana, morango, granola e mel."],
        ["Barca para dois", 5900, "1 litro de açaí, frutas, creme de ninho, paçoca, granola e calda à escolha."],
        [
          "Barca família",
          8900,
          "2 litros de açaí com 6 complementos à escolha. Serve quatro pessoas.",
          [group("calda", "Calda", 1, 1, [["Chocolate", 0], ["Morango", 0], ["Caramelo", 0]])],
        ],
      ],
    ],
    [
      "Cremes e sorvetes",
      [
        ["Creme de cupuaçu", 1600, "Copo de 400 ml, com granola."],
        ["Creme de ninho com morango", 1800, "Copo de 400 ml, com morango picado."],
        [
          "Sorvete na casquinha",
          800,
          "Duas bolas na casquinha crocante.",
          [group("sabor", "Sabor", 1, 1, [["Creme", 0], ["Chocolate", 0], ["Flocos", 0]])],
        ],
      ],
    ],
    [
      "Bebidas",
      [
        ["Vitamina de açaí", 1500, "Açaí batido com banana e leite. 500 ml."],
        ["Água de coco", 800, "Coco verde gelado, aberto na hora."],
        ["Refrigerante lata", 700, "350 ml."],
        ["Água mineral", 400, "500 ml, com ou sem gás."],
      ],
    ],
  ]),
};

export const BURGER_EXAMPLE_MENU: NicheExampleMenu = {
  slug: "brasa-burger",
  name: "Brasa Burger",
  theme: { ...theme("brasa-burger", "#b45309", "paper"), style: "poster" },
  menu: exampleMenu([
    [
      "Burgers",
      [
        [
          "Brasa clássico",
          2990,
          "Pão brioche, blend de 160 g na brasa, queijo prato, alface, tomate e maionese da casa.",
          [
            group("ponto", "Ponto da carne", 1, 1, [["Ao ponto", 0], ["Bem passado", 0], ["Malpassado", 0]]),
            group("tamanho", "Tamanho", 1, 1, [["Simples", 0], ["Duplo (2 × 160 g)", 1200]]),
            group("extras", "Adicionais", 0, 3, [["Bacon", 400], ["Cheddar", 350], ["Ovo", 250], ["Cebola caramelizada", 300]]),
          ],
        ],
        ["Cheddar bacon", 3490, "Blend de 160 g, cheddar cremoso, bacon crocante e cebola crispy."],
        ["Smash duplo", 2790, "Dois smash de 90 g, queijo americano, picles e molho especial."],
        ["Chicken crispy", 2690, "Sobrecoxa empanada, alface, tomate e maionese de ervas."],
        ["Veggie", 2890, "Burger de grão-de-bico, queijo coalho, rúcula e tomate confit."],
      ],
    ],
    [
      "Combos",
      [
        [
          "Combo Brasa",
          4290,
          "Brasa clássico, batata frita média e refrigerante lata.",
          [group("refri", "Refrigerante", 1, 1, [["Coca-Cola", 0], ["Guaraná", 0], ["Coca-Cola Zero", 0]])],
        ],
        ["Combo smash", 3990, "Smash duplo, batata frita média e refrigerante lata."],
      ],
    ],
    [
      "Acompanhamentos",
      [
        ["Batata frita", 1690, "300 g, crocante, com sal e páprica."],
        ["Batata cheddar e bacon", 2690, "300 g de batata com cheddar cremoso e bacon."],
        ["Onion rings", 1990, "Anéis de cebola empanados, com molho barbecue."],
      ],
    ],
    [
      "Bebidas",
      [
        ["Refrigerante lata", 700, "350 ml."],
        [
          "Milkshake",
          1890,
          "Copo de 400 ml.",
          [group("sabor", "Sabor", 1, 1, [["Chocolate", 0], ["Morango", 0], ["Ovomaltine", 0]])],
        ],
        ["Cerveja long neck", 1200, "355 ml, bem gelada."],
        ["Água mineral", 400, "500 ml, com ou sem gás."],
      ],
    ],
  ]),
};

// Second batch (2026-12-17): a lunch-box place and a pizzeria. Slugs checked
// free in production (404) that day.
export const MARMITA_EXAMPLE_MENU: NicheExampleMenu = {
  slug: "panela-da-vila",
  name: "Panela da Vila",
  theme: theme("panela-da-vila", "#15803d", "paper"),
  menu: exampleMenu([
    [
      "Marmitas",
      [
        [
          "Marmita do dia",
          1800,
          "Arroz, feijão, a mistura e duas guarnições à sua escolha.",
          [
            group("tamanho", "Tamanho", 1, 1, [["Pequena (500 g)", 0], ["Média (750 g)", 400], ["Grande (1 kg)", 800]]),
            group("mistura", "Mistura", 1, 1, [
              ["Frango grelhado", 0],
              ["Bife acebolado", 300],
              ["Filé de peixe empanado", 400],
              ["Linguiça toscana", 0],
            ]),
            group("guarnicoes", "Guarnições", 0, 2, [
              ["Farofa", 0],
              ["Salada", 0],
              ["Purê de batata", 0],
              ["Macarrão", 0],
              ["Legumes refogados", 0],
            ]),
          ],
        ],
        ["Marmita fitness", 2400, "Arroz integral, frango grelhado, brócolis e cenoura. 500 g."],
        ["Marmita kids", 1400, "Arroz, feijão, frango em tiras e purê. 350 g."],
      ],
    ],
    [
      "Pratos da semana",
      [
        ["Feijoada (quarta e sábado)", 2900, "Feijoada completa com arroz, couve, farofa, torresmo e laranja. 900 g."],
        ["Strogonoff de frango (terça)", 2400, "Com arroz e batata palha. 750 g."],
        ["Bife à parmegiana (quinta)", 2900, "Com arroz e fritas. 800 g."],
        ["Peixe frito (sexta)", 2800, "Filé de tilápia com arroz, feijão e salada. 800 g."],
      ],
    ],
    [
      "Porções extras",
      [
        ["Ovo frito", 300, "Uma unidade."],
        ["Porção de fritas", 1200, "300 g."],
        ["Salada extra", 600, "Alface, tomate, cenoura e pepino."],
      ],
    ],
    [
      "Bebidas e sobremesa",
      [
        ["Suco natural", 800, "500 ml.", [group("sabor", "Sabor", 1, 1, [["Laranja", 0], ["Limão", 0], ["Maracujá", 0]])]],
        ["Refrigerante lata", 600, "350 ml."],
        ["Pudim", 700, "Fatia de pudim de leite."],
      ],
    ],
  ]),
};

const PIZZA_FLAVORS: [string, number][] = [
  ["Mussarela", 0],
  ["Calabresa", 0],
  ["Margherita", 0],
  ["Frango com catupiry", 0],
  ["Portuguesa", 0],
  ["Quatro queijos", 600],
  ["Camarão", 1200],
];

const pizzaSize = () => group("tamanho", "Tamanho", 1, 1, [["Média (6 fatias)", 0], ["Grande (8 fatias)", 1200]]);
const pizzaCrust = () =>
  group("borda", "Borda recheada", 0, 1, [["Catupiry", 800], ["Cheddar", 800], ["Chocolate", 900]]);

export const PIZZA_EXAMPLE_MENU: NicheExampleMenu = {
  slug: "forno-do-largo",
  name: "Forno do Largo",
  theme: { ...theme("forno-do-largo", "#b91c1c", "dots"), style: "poster" },
  menu: exampleMenu([
    [
      "Pizzas salgadas",
      [
        ["Mussarela", 4200, "Molho de tomate, mussarela e orégano.", [pizzaSize(), pizzaCrust()]],
        ["Calabresa", 4400, "Calabresa fatiada, cebola e azeitona.", [pizzaSize(), pizzaCrust()]],
        ["Margherita", 4600, "Mussarela, tomate e manjericão fresco.", [pizzaSize(), pizzaCrust()]],
        ["Frango com catupiry", 4800, "Frango desfiado temperado e catupiry.", [pizzaSize(), pizzaCrust()]],
        ["Portuguesa", 4800, "Presunto, ovo, cebola, ervilha, mussarela e azeitona.", [pizzaSize(), pizzaCrust()]],
        ["Quatro queijos", 5400, "Mussarela, provolone, parmesão e catupiry.", [pizzaSize(), pizzaCrust()]],
        ["Camarão", 6000, "Camarão refogado, catupiry e mussarela.", [pizzaSize(), pizzaCrust()]],
        [
          "Meio a meio",
          4800,
          "Escolha os dois sabores. Quatro queijos e camarão têm acréscimo, mostrado no sabor.",
          [
            pizzaSize(),
            group("metade1", "Primeira metade", 1, 1, PIZZA_FLAVORS),
            group("metade2", "Segunda metade", 1, 1, PIZZA_FLAVORS),
            pizzaCrust(),
          ],
        ],
      ],
    ],
    [
      "Pizzas doces",
      [
        ["Chocolate com morango", 4600, "Chocolate ao leite e morango fresco. Média, 6 fatias."],
        ["Banana com canela", 4200, "Banana, açúcar, canela e leite condensado. Média, 6 fatias."],
        ["Prestígio", 4600, "Chocolate e coco ralado. Média, 6 fatias."],
      ],
    ],
    [
      "Esfihas e entradas",
      [
        ["Pão de alho", 1600, "Seis unidades, com queijo."],
        ["Esfiha aberta de carne", 600, "Unidade."],
      ],
    ],
    [
      "Bebidas",
      [
        ["Refrigerante 2 litros", 1400, "Coca-Cola ou Guaraná.", [group("refri", "Refrigerante", 1, 1, [["Coca-Cola", 0], ["Guaraná", 0]])]],
        ["Refrigerante lata", 700, "350 ml."],
        ["Cerveja long neck", 1200, "355 ml, bem gelada."],
        ["Água mineral", 400, "500 ml, com ou sem gás."],
      ],
    ],
  ]),
};

export const FULL_EXAMPLE_MENUS: Record<Locale, { slug: string; menu: Menu; theme: MenuTheme }> = {
  "pt-BR": {
    slug: "seu-restaurante",
    theme: theme("seu-restaurante", "#c84630", "doodles"),
    menu: exampleMenu([
      [
        "Lanches",
        [
          [
            "X-Burguer",
            2590,
            "Pão brioche, hambúrguer de 150 g, queijo prato e maionese da casa.",
            [
              group("tamanho", "Tamanho", 1, 1, [["Simples", 0], ["Duplo", 800]]),
              group("turbine", "Turbine seu lanche", 0, 3, [["Bacon", 300], ["Cheddar", 250], ["Ovo", 200]]),
            ],
          ],
          ["X-Salada", 2790, "Hambúrguer de 150 g, queijo prato, alface, tomate e maionese da casa."],
          ["X-Bacon", 3190, "Hambúrguer de 150 g, queijo prato, bacon crocante e cebola caramelizada."],
          ["X-Tudo", 3690, "Dois hambúrgueres, queijo, presunto, bacon, ovo, alface e tomate."],
          ["Burguer vegetariano", 2990, "Hambúrguer de grão-de-bico, queijo, rúcula e tomate seco."],
        ],
      ],
      [
        "Porções",
        [
          ["Batata frita", 1890, "400 g, crocante, com sal e orégano. Serve duas pessoas."],
          ["Batata com cheddar e bacon", 2990, "400 g de batata coberta com cheddar cremoso e bacon em cubos."],
          ["Anéis de cebola", 2290, "Empanados na hora, com molho barbecue."],
        ],
      ],
      [
        "Pratos do dia",
        [
          ["Prato feito", 2490, "Arroz, feijão, bife acebolado, batata frita e salada."],
          ["Frango grelhado", 2690, "Filé de frango, arroz, feijão, legumes salteados e salada."],
        ],
      ],
      [
        "Bebidas",
        [
          ["Coca-Cola lata", 790, "350 ml, bem gelada."],
          ["Guaraná lata", 690, "350 ml, bem gelado."],
          [
            "Suco natural",
            990,
            "Feito na hora. Copo de 400 ml.",
            [group("sabor", "Sabor", 1, 1, [["Laranja", 0], ["Limão", 0], ["Maracujá", 0]])],
          ],
          ["Água mineral", 450, "500 ml, com ou sem gás."],
        ],
      ],
      [
        "Sobremesas",
        [
          ["Pudim de leite", 1290, "Fatia do pudim da casa, com calda de caramelo."],
          ["Brownie com sorvete", 1890, "Brownie quente com uma bola de sorvete de creme."],
        ],
      ],
    ]),
  },
  es: {
    slug: "tu-restaurante",
    theme: theme("tu-restaurante", "#2f7d4f", "doodles"),
    menu: exampleMenu([
      [
        "Tacos",
        [
          [
            "Tacos al pastor",
            8500,
            "Con piña, cebolla y cilantro. Tortilla de maíz hecha a mano.",
            [
              group("orden", "Orden", 1, 1, [["3 tacos", 0], ["5 tacos", 5000]]),
              group("extras", "Agrega", 0, 3, [["Queso", 1500], ["Aguacate", 2000], ["Cebollitas", 1000]]),
            ],
          ],
          ["Tacos de suadero", 8500, "Orden de tres, con cebolla, cilantro y salsa verde."],
          ["Tacos de bistec", 9000, "Orden de tres, bistec a la plancha con cebolla asada."],
          ["Campechanos", 9500, "Orden de tres, bistec y longaniza con chicharrón."],
          ["Gringa", 7500, "Tortilla de harina con pastor, queso gratinado y piña."],
        ],
      ],
      [
        "Antojitos",
        [
          ["Quesadilla", 6500, "Tortilla de maíz con queso Oaxaca. Agrega flor de calabaza o champiñones."],
          ["Guacamole con totopos", 7000, "Aguacate, jitomate, cebolla, chile serrano y limón."],
          ["Elote preparado", 4500, "Con mayonesa, queso cotija, chile en polvo y limón."],
        ],
      ],
      [
        "Platillos",
        [
          ["Enchiladas verdes", 12000, "Tres enchiladas de pollo con salsa verde, crema y queso. Con arroz y frijoles."],
          ["Pozole rojo", 11000, "Tazón grande con cerdo, lechuga, rábano, orégano y tostadas."],
        ],
      ],
      [
        "Bebidas",
        [
          [
            "Agua fresca",
            3500,
            "Vaso de 500 ml, hecha en casa.",
            [group("sabor", "Sabor", 1, 1, [["Horchata", 0], ["Jamaica", 0], ["Tamarindo", 0]])],
          ],
          ["Refresco", 3000, "Botella de vidrio de 355 ml."],
          ["Agua mineral", 2500, "Botella de 600 ml."],
        ],
      ],
      [
        "Postres",
        [
          ["Flan napolitano", 4500, "Rebanada del flan de la casa, con cajeta."],
          ["Churros", 5000, "Cinco churros con azúcar y canela, con chocolate para remojar."],
        ],
      ],
    ]),
  },
  en: {
    slug: "your-restaurant",
    theme: theme("your-restaurant", "#1f4e79", "doodles"),
    menu: exampleMenu([
      [
        "Burgers",
        [
          [
            "Classic cheeseburger",
            1250,
            "Quarter-pound patty, American cheese, pickles, onion and house sauce.",
            [
              group("size", "Size", 1, 1, [["Single", 0], ["Double", 400]]),
              group("addons", "Add-ons", 0, 3, [["Bacon", 200], ["Extra cheese", 100], ["Fried egg", 150]]),
            ],
          ],
          ["Bacon BBQ burger", 1450, "Cheddar, crispy bacon, onion rings and smoky barbecue sauce."],
          ["Double smash", 1550, "Two smashed patties, double cheese, grilled onions."],
          ["Veggie burger", 1150, "Black bean patty, pepper jack, avocado and chipotle mayo."],
        ],
      ],
      [
        "Sides",
        [
          ["Fries", 450, "Hand-cut, sea salt. Big enough to share."],
          ["Onion rings", 550, "Beer-battered, with ranch."],
          ["Mac and cheese", 650, "Baked with three cheeses and a crumb topping."],
        ],
      ],
      [
        "Plates",
        [
          ["Chicken tenders", 1200, "Four hand-breaded tenders with fries and honey mustard."],
          ["Grilled chicken salad", 1300, "Romaine, tomato, cucumber, croutons and ranch."],
        ],
      ],
      [
        "Drinks",
        [
          ["Fresh lemonade", 350, "16 oz, squeezed every morning."],
          ["Iced tea", 300, "16 oz, sweet or unsweetened. Free refills."],
          ["Soda", 275, "Coke, Diet Coke or Sprite."],
          [
            "Milkshake",
            650,
            "Thick and cold, with whipped cream.",
            [group("flavor", "Flavor", 1, 1, [["Vanilla", 0], ["Chocolate", 0], ["Strawberry", 0]])],
          ],
        ],
      ],
      [
        "Desserts",
        [
          ["Apple pie", 550, "Warm slice, add a scoop of vanilla for $1."],
          ["Brownie sundae", 700, "Warm brownie, vanilla ice cream and hot fudge."],
        ],
      ],
    ]),
  },
};
