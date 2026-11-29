export const categories = [
  "Café da manhã",
  "Almoço e jantar",
  "Carnes e churrasco",
  "Bebidas coletivas",
  "Temperos",
  "Hortifruti",
  "Produtos de limpeza",
  "Produtos de uso coletivo",
  "Outros itens essenciais",
] as const;
export const stages = [
  "Antes da viagem",
  "Durante a viagem",
  "Antes de ir embora",
] as const;
export const sections = [
  "inicio",
  "mercado",
  "rateio",
  "puri",
  "casa",
  "programacao",
  "avisos",
  "administracao",
] as const;
export type Section = (typeof sections)[number];
export type Role = "grupo" | "admin";
export type Item = {
  id: string;
  name: string;
  qty: number;
  unit: string;
  category: string;
  note: string;
  done: boolean;
};
export type Task = { id: string; name: string; stage: string; done: boolean };
export type Expense = { id: string; name: string; cents: number; date: string };
export type Issue = { id: string; name: string; note: string; cents: number };
export type Event = {
  id: string;
  name: string;
  date: string;
  time: string;
  place: string;
  note: string;
};
export type Notice = { id: string; name: string; note: string; kind: string };
export type Trip = {
  settings: {
    start: string;
    end: string;
    people: number;
    split: number;
    base: number;
    pix: string;
    note: string;
    donation: number;
    goal: number;
    donationPix: string;
    qr: string;
    address: string;
    maps: string;
    wifi: string;
    parking: string;
    water: string;
    rules: string;
  };
  items: Item[];
  tasks: Task[];
  expenses: Expense[];
  issues: Issue[];
  events: Event[];
  notices: Notice[];
};
export type Collection = Exclude<keyof Trip, "settings">;
export const money = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    cents / 100,
  );
export const dateBR = (date: string) =>
  date ? date.split("-").reverse().join("/") : "A definir";
export const todaySP = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const daysUntil = (date: string, today: string) =>
  Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
export const total = (d: Trip) =>
  d.settings.base + d.expenses.reduce((s, x) => s + x.cents, 0);
export function division(cents: number, n: number) {
  return n
    ? {
        each: Math.round(cents / n),
        difference: cents - Math.round(cents / n) * n,
      }
    : { each: 0, difference: 0 };
}
export const progress = (rows: { done: boolean }[]) => ({
  count: rows.filter((x) => x.done).length,
  percent: rows.length
    ? Math.round((rows.filter((x) => x.done).length * 100) / rows.length)
    : 0,
});
export const normalize = (v: string) =>
  v
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");
export function seed(demo = false): Trip {
  const products: [string, number, string][] = [
    ["Arroz", 1, "kg"],
    ["Feijão", 1, "kg"],
    ["Macarrão", 1, "pacote"],
    ["Óleo", 1, "garrafa"],
    ["Sal", 4, "pacote"],
    ["Açúcar", 0, "kg"],
    ["Café", 0, "pacote"],
    ["Leite", 0, "L"],
    ["Pão", 0, "un"],
    ["Manteiga", 0, "pote"],
    ["Ovos", 0, "dúzia"],
    ["Carne", 2, "kg"],
    ["Frango", 2, "kg"],
    ["Alho", 4, "un"],
    ["Cebola", 5, "kg"],
    ["Água", 3, "L"],
    ["Papel higiênico", 7, "pacote"],
    ["Detergente", 6, "un"],
    ["Esponja", 6, "un"],
    ["Sacos de lixo", 6, "pacote"],
    ["Desinfetante", 6, "L"],
  ];
  const chores = [
    [
      "Verificar abastecimento de água",
      "Conferir gás de cozinha",
      "Verificar geladeira",
      "Conferir chuveiros",
      "Verificar ventiladores",
      "Conferir iluminação",
      "Verificar condições dos banheiros",
      "Conferir produtos de limpeza",
      "Verificar condições gerais da casa",
    ],
    [
      "Manter a cozinha organizada",
      "Lavar a louça",
      "Retirar o lixo",
      "Manter os banheiros limpos",
      "Limpar a churrasqueira após o uso",
      "Evitar desperdício de água",
      "Evitar desperdício de energia",
      "Manter áreas comuns organizadas",
      "Cuidar dos móveis e equipamentos",
    ],
    [
      "Recolher todo o lixo",
      "Limpar a cozinha",
      "Lavar a louça",
      "Limpar a churrasqueira",
      "Organizar os ambientes",
      "Retirar alimentos perecíveis",
      "Conferir portas e janelas",
      "Desligar equipamentos desnecessários",
      "Verificar as condições gerais da casa",
    ],
  ];
  return {
    settings: {
      start: demo ? "2027-01-15" : "",
      end: demo ? "2027-01-20" : "",
      people: demo ? 12 : 0,
      split: demo ? 12 : 0,
      base: demo ? 144000 : 0,
      pix: "",
      note: "",
      donation: demo ? 35000 : 0,
      goal: demo ? 50000 : 0,
      donationPix: "",
      qr: "",
      address: "",
      maps: "",
      wifi: "",
      parking: "",
      water: "",
      rules: "",
    },
    items: products.map(([name, category, unit], i) => ({
      id: "p" + i,
      name,
      category: categories[category],
      unit,
      qty: 1,
      done: demo && i < 8,
      note: "",
    })),
    tasks: chores.flatMap((group, i) =>
      group.map((name, j) => ({
        id: "t" + i + j,
        name,
        stage: stages[i],
        done: demo && i === 0 && j < 6,
      })),
    ),
    expenses: [],
    issues: [],
    events: demo
      ? [
          {
            id: "e1",
            name: "Chegada do grupo",
            date: "2027-01-15",
            time: "14:00",
            place: "Casa em Figueira",
            note: "",
          },
          {
            id: "e2",
            name: "Pôr do sol na lagoa",
            date: "2027-01-15",
            time: "18:00",
            place: "Lagoa de Araruama",
            note: "",
          },
        ]
      : [],
    notices: demo
      ? [
          {
            id: "n1",
            name: "Compra coletiva",
            note: "Confira a lista do mercado antes de sugerir novos produtos.",
            kind: "Mercado",
          },
          {
            id: "n2",
            name: "Cuidados com a casa",
            note: "Vamos economizar água durante a estadia.",
            kind: "Casa",
          },
        ]
      : [],
  };
}
