import {
  categories,
  normalize,
  seed,
  type Role,
  type Trip,
  type Collection,
} from "./model";
export type Change = { action: string; fields: Record<string, unknown> };
export class InputError extends Error {}
export function deny(message: string): never {
  throw new InputError(message);
}
const str = (v: unknown, max = 180, required = true) => {
  if (typeof v !== "string" || v.trim().length > max || (required && !v.trim()))
    deny("Confira os campos de texto.");
  return v.trim();
};
const num = (v: unknown, min: number, max: number, integer = true) => {
  if (
    (typeof v !== "string" && typeof v !== "number") ||
    String(v).trim() === ""
  )
    deny("Informe um número válido.");
  const n = Number(v);
  if (
    !Number.isFinite(n) ||
    n < min ||
    n > max ||
    (integer && !Number.isSafeInteger(n))
  )
    deny("Valor numérico fora do intervalo.");
  return n;
};
export const cents = (v: unknown) => {
  const s = String(v ?? "")
    .trim()
    .replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s))
    deny("Informe um valor com até duas casas decimais.");
  const [a, b = ""] = s.split(".");
  return Number(a) * 100 + Number(b.padEnd(2, "0"));
};
const date = (v: unknown, optional = false) => {
  const s = str(v, 10, !optional);
  if (optional && !s) return s;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
    Number.isNaN(Date.parse(s)) ||
    new Date(s).toISOString().slice(0, 10) !== s
  )
    deny("Data inválida.");
  return s;
};
const choice = (v: unknown, options: readonly string[]) => {
  const s = str(v);
  if (!options.includes(s)) deny("Opção inválida.");
  return s;
};
const opt = (v: unknown, max = 1200) => str(v ?? "", max, false);
function updateRow<T extends { id: string }>(
  rows: T[],
  id: unknown,
  entry: Omit<T, "id">,
) {
  if (id) {
    const row = rows.find((x) => x.id === id);
    if (!row) deny("Registro não encontrado.");
    Object.assign(row, entry);
  } else {
    if (rows.length >= 500) deny("Limite de registros desta viagem atingido.");
    rows.push({ ...entry, id: crypto.randomUUID() } as T);
  }
}
export function applyChange(
  current: Trip,
  role: Role,
  { action, fields: f }: Change,
): Trip {
  if (!f || typeof f !== "object" || Array.isArray(f)) deny("Dados inválidos.");
  if (
    role !== "admin" &&
    (action === "reset" ||
      action === "donation" ||
      (action === "split" && "pix" in f))
  )
    deny("Esta alteração exige acesso administrativo.");
  const d = structuredClone(current);
  if (action === "item") {
    const name = str(f.name, 90);
    if (
      d.items.some(
        (x) => x.id !== f.id && normalize(x.name) === normalize(name),
      )
    )
      deny("Esse produto já está na lista. Ajuste a quantidade.");
    updateRow(d.items, f.id, {
      name,
      qty: num(f.qty, 0.01, 9999, false),
      unit: str(f.unit, 20),
      category: choice(f.category, categories),
      note: opt(f.note),
      done: d.items.find((x) => x.id === f.id)?.done ?? false,
    });
  } else if (action === "quantity") {
    const item = d.items.find((x) => x.id === f.id);
    if (!item) deny("Produto não encontrado.");
    item.qty = num(f.qty, 0.01, 9999, false);
  } else if (action === "shoppingCheck") {
    const row = d.items.find((x) => x.id === f.id);
    if (!row || typeof f.done !== "boolean") deny("Registro inválido.");
    row.done = f.done;
  } else if (action === "expense")
    updateRow(d.expenses, f.id, {
      name: str(f.name),
      date: date(f.date),
      cents: cents(f.amount),
    });
  else if (action === "issue")
    updateRow(d.issues, f.id, {
      name: str(f.name),
      note: opt(f.note),
      cents: cents(f.amount || "0"),
    });
  else if (action === "event") {
    const time = str(f.time, 5);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) deny("Horário inválido.");
    updateRow(d.events, f.id, {
      name: str(f.name),
      date: date(f.date),
      time,
      place: str(f.place),
      note: opt(f.note),
    });
  } else if (action === "notice")
    updateRow(d.notices, f.id, {
      name: str(f.name),
      kind: str(f.kind, 40),
      note: str(f.note, 1200),
    });
  else if (action === "remove") {
    const key = choice(f.collection, [
      "items",
      "events",
      "notices",
      "expenses",
      "issues",
    ]) as Collection;
    const index = d[key].findIndex((x) => x.id === f.id);
    if (index < 0) deny("Registro não encontrado.");
    d[key].splice(index, 1);
  } else if (action === "trip") {
    const start = date(f.start),
      end = date(f.end);
    if (end < start) deny("A volta deve ocorrer após a chegada.");
    Object.assign(d.settings, { start, end, people: num(f.people, 1, 1000) });
  } else if (action === "split") {
    Object.assign(d.settings, {
      base: cents(f.base),
      split: num(f.split, 1, 1000),
      pix: role === "admin" && "pix" in f ? opt(f.pix, 150) : d.settings.pix,
      note: opt(f.note),
    });
  } else if (action === "reportDonation") {
    const amount = cents(f.amount);
    if (!amount || f.transferred !== true)
      deny("Confirme o Pix realizado e informe um valor positivo.");
    if (
      !(d.settings.donationPix || d.settings.qr) ||
      f.pix !== d.settings.donationPix ||
      f.qr !== d.settings.qr
    )
      deny("Confira o Pix atual do Puri.");
    const receipt = str(f.receipt, 36);
    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        receipt,
      )
    )
      deny("Confirmação inválida.");
    const recent = d.recentDonationRequests ?? [];
    if (recent.includes(receipt)) return d;
    d.settings.donation += amount;
    d.recentDonationRequests = [...recent.slice(-255), receipt];
  } else if (action === "donation") {
    const qr = opt(f.qr, 180);
    if (qr && !/^\/pix\/[a-zA-Z0-9_-]+\.(png|webp)$/.test(qr))
      deny("Use um arquivo local em /pix/.");
    Object.assign(d.settings, {
      donation: cents(f.donation),
      goal: cents(f.goal || "0"),
      donationPix: opt(f.donationPix, 150),
      qr,
    });
  } else if (action === "house") {
    const maps = opt(f.maps, 400);
    if (maps) {
      let url: URL;
      try {
        url = new URL(maps);
      } catch {
        deny("Link do Maps inválido.");
      }
      if (
        url.protocol !== "https:" ||
        ![
          "maps.google.com",
          "www.google.com",
          "maps.app.goo.gl",
          "goo.gl",
        ].includes(url.hostname)
      )
        deny("Use um endereço HTTPS do Google Maps.");
    }
    Object.assign(d.settings, {
      maps,
      address: opt(f.address),
      wifi: opt(f.wifi),
      rules: opt(f.rules),
      water: opt(f.water),
      parking: opt(f.parking),
    });
  } else if (action === "reset") {
    if (f.confirm !== "ARQUIVAR") deny("Digite ARQUIVAR para confirmar.");
    return seed();
  } else deny("Ação desconhecida.");
  return d;
}
