import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("migration PostgreSQL protege os dados, controla concorrência e arquiva de forma atômica", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon; create role authenticated; create role service_role;",
    );
    await db.exec(
      await readFile(
        new URL("../supabase/migrations/001_viagem.sql", import.meta.url),
        "utf8",
      ),
    );
    const query = async (sql: string, args: unknown[] = []) => {
      const r = await db.query<{ v: unknown }>(sql, args);
      return r.rows[0]?.v;
    };
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(db.exec("select public.fig_read()"));
      await assert.rejects(db.exec("select * from figueira.trip"));
      await db.exec("reset role");
    }
    assert.equal(
      await query(
        "select count(*)::int as v from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='figueira' and c.relrowsecurity",
      ),
      3,
    );
    await db.exec("set role service_role");
    assert.equal(
      await query("select public.fig_save(0,1,'{\"demo\":1}',false,null) as v"),
      true,
    );
    assert.equal(
      await query("select public.fig_save(0,1,'{}',false,null) as v"),
      false,
    );
    assert.equal(
      await query("select public.fig_save(1,1,'{}',true,null) as v"),
      true,
    );
    assert.equal(
      await query("select public.fig_rotate(1,$1) as v", [
        "a".repeat(36) + "." + "0".repeat(128),
      ]),
      false,
    );
    assert.equal(
      await query("select public.fig_rotate(2,$1) as v", [
        "a".repeat(36) + "." + "0".repeat(128),
      ]),
      true,
    );
    for (let i = 0; i < 12; i++)
      assert.equal(
        await query("select public.fig_throttle('grupo') as v"),
        true,
      );
    assert.equal(
      await query("select public.fig_throttle('grupo') as v"),
      false,
    );
    await db.exec("reset role");
    assert.deepEqual(await query("select doc as v from figueira.archives"), {
      demo: 1,
    });
  } finally {
    await db.close();
  }
});
