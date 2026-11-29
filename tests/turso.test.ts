import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";
import { tursoOperation } from "../lib/turso";

test("Turso preserva revisão, arquivo, acesso e limite de tentativas", async () => {
  const db = createClient({ url: "file::memory:?cache=shared" });
  try {
    const sql = await readFile(
      new URL("../turso/001_viagem.sql", import.meta.url),
      "utf8",
    );
    await db.executeMultiple(sql);
    const run = (name: string, body: Record<string, unknown> = {}) =>
      tursoOperation(db, name, body);
    const save = {
      expected_rev: 0,
      expected_epoch: 1,
      new_doc: { items: [] },
      archive_old: false,
    };
    assert.equal(await run("fig_save", save), true);
    assert.equal(await run("fig_save", save), false);
    assert.equal(
      await run("fig_save", {
        ...save,
        expected_rev: 1,
        archive_old: true,
        previous_defaults: {},
      }),
      true,
    );
    assert.equal(
      (await db.execute("select count(*) as n from fig_archives")).rows[0].n,
      1,
    );
    assert.equal(
      await run("fig_rotate", { expected_epoch: 2, new_hash: "hash" }),
      true,
    );
    assert.equal(((await run("fig_read")) as { epoch: number }).epoch, 3);
    for (let n = 0; n < 12; n++)
      assert.equal(await run("fig_throttle", { p_bucket: "grupo" }), true);
    assert.equal(await run("fig_throttle", { p_bucket: "grupo" }), false);
  } finally {
    db.close();
  }
});
