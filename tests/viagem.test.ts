import test from "node:test";
import assert from "node:assert/strict";
import { applyChange, cents } from "../lib/actions";
import { seed, division, daysUntil, total, progress } from "../lib/model";
import {
  hashPassword,
  matchPassword,
  issueSession,
  readSession,
  lifetime,
} from "../lib/auth";
test("a viagem real começa sem valores fictícios e só com itens coletivos", () => {
  const d = seed();
  assert.equal(d.items.length, 21);
  assert.equal(total(d), 0);
  assert.equal(d.settings.start, "");
  assert.equal(d.events.length, 0);
});
test("rateio em centavos inclui compras adicionais e informa resíduos com sinal", () => {
  assert.equal(cents("12,07"), 1207);
  assert.throws(() => cents("1,234"));
  assert.throws(() => cents("-1"));
  const d = applyChange(seed(), "admin", {
    action: "split",
    fields: { base: "1500,00", split: "10" },
  });
  const n = applyChange(d, "admin", {
    action: "expense",
    fields: { name: "Reposição", date: "2027-01-17", amount: "0.06" },
  });
  assert.equal(total(n), 150006);
  assert.deepEqual(division(total(n), 10), { each: 15001, difference: -4 });
  assert.deepEqual(division(100, 3), { each: 33, difference: 1 });
  assert.equal(daysUntil("2027-01-01", "2026-12-31"), 1);
});
test("participante pode sugerir e atualizar produtos, duplicatas são rejeitadas", () => {
  const d = seed();
  const fields = {
    name: "Cuscuz",
    category: "Café da manhã",
    unit: "kg",
    qty: "2",
  };
  const n = applyChange(d, "grupo", { action: "item", fields });
  assert.equal(n.items.length, 22);
  assert.throws(() =>
    applyChange(n, "grupo", {
      action: "item",
      fields: { ...fields, name: " CÚSCUZ " },
    }),
  );
  const done = applyChange(n, "grupo", {
    action: "shoppingCheck",
    fields: { id: n.items[0].id, done: true },
  });
  assert.equal(progress(done.items).count, 1);
  assert.throws(() =>
    applyChange(d, "grupo", {
      action: "quantity",
      fields: { id: "p0", qty: 0 },
    }),
  );
  assert.throws(() =>
    applyChange(d, "admin", {
      action: "taskCheck",
      fields: { id: "t00", done: true },
    }),
  );
});
test("permissões administrativas e validações também se aplicam no servidor", () => {
  const d = seed();
  for (const action of [
    "trip",
    "split",
    "donation",
    "reset",
    "event",
    "remove",
    "task",
    "notice",

    "expense",
    "rotate",
  ])
    assert.throws(() => applyChange(d, "grupo", { action, fields: {} }));
  assert.throws(() =>
    applyChange(d, "admin", {
      action: "trip",
      fields: { start: "2027-02-30", end: "2027-03-06", people: 8 },
    }),
  );
  assert.throws(() =>
    applyChange(d, "admin", {
      action: "house",
      fields: { maps: "javascript:alert(1)" },
    }),
  );
  assert.throws(() =>
    applyChange(d, "admin", {
      action: "donation",
      fields: { qr: "https://example.com/q.png", donation: 0 },
    }),
  );
  const n = applyChange(d, "grupo", {
    action: "issue",
    fields: { name: "Chuveiro", note: "Precisa de revisão", amount: "150" },
  });
  assert.equal(n.issues[0].cents, 15000);
});
test("nova viagem exige confirmação; administração pode corrigir o total", () => {
  const d = seed(true);
  assert.equal(total(d), 0);
  assert.equal(d.settings.donation, 0);
  assert.equal(d.settings.goal, 0);
  assert.throws(() =>
    applyChange(d, "admin", { action: "reset", fields: { confirm: "" } }),
  );
  assert.deepEqual(
    applyChange(d, "admin", {
      action: "reset",
      fields: { confirm: "ARQUIVAR" },
    }),
    seed(),
  );
  const n = applyChange(d, "admin", {
    action: "donation",
    fields: { donation: "10.99", goal: 0 },
  });
  assert.equal(n.settings.donation, 1099);
  assert.equal(total(n), total(d));
});
test("senhas com sal e sessões autenticadas, com expiração e proteção do papel", async () => {
  const h = await hashPassword("um-codigo-do-grupo");
  assert.ok(await matchPassword("um-codigo-do-grupo", h));
  assert.equal(await matchPassword("outra-senha", h), false);
  const token = issueSession("grupo", 5, "segredo-de-teste", 100000);
  assert.deepEqual(readSession(token, "segredo-de-teste", 100000), {
    role: "grupo",
    version: 5,
  });
  assert.equal(
    readSession(token.replace("grupo", "admin"), "segredo-de-teste", 100000),
    null,
  );
  assert.equal(
    readSession(token, "segredo-de-teste", 100000 + lifetime * 1000),
    null,
  );
});
test("participantes registram Pix uma vez e não alteram a chave", () => {
  const d = seed();
  d.settings.donationPix = "pix-do-puri";
  const report = {
    action: "reportDonation",
    fields: {
      transferred: true,
      receipt: crypto.randomUUID(),
      pix: "pix-do-puri",
      qr: "",
      amount: "17.75",
    },
  };
  const n = applyChange(d, "grupo", report);
  assert.equal(n.settings.donation, 1775);
  assert.equal(applyChange(n, "grupo", report).settings.donation, 1775);
  assert.throws(() =>
    applyChange(d, "grupo", {
      action: "split",
      fields: { base: "0", split: 1, pix: "outra" },
    }),
  );
  assert.equal(
    applyChange(d, "grupo", {
      action: "split",
      fields: { base: "12", split: 2 },
    }).settings.base,
    1200,
  );
});
