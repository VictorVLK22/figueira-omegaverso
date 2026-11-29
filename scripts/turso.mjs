import { createClient } from "@libsql/client/web";
import { readFile, writeFile } from "node:fs/promises";
import { randomBytes, scryptSync } from "node:crypto";
const url = process.env.TURSO_DATABASE_URL,
  authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken)
  throw Error("Preencha TURSO_DATABASE_URL e TURSO_AUTH_TOKEN em .env.local.");
const db = createClient({
  url: url.replace(/^turso:\/\//, "libsql://"),
  authToken,
});
try {
  const migration = await readFile(
    new URL("../turso/001_viagem.sql", import.meta.url),
    "utf8",
  );
  await db.batch(
    migration
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean),
    "write",
  );
  await db.execute("SELECT rev FROM fig_trip WHERE id=1");
} catch {
  throw Error(
    "Falha no Turso. Confira a URL e se o token deste banco permite leitura e escrita.",
  );
} finally {
  db.close();
}
console.log("Banco Turso inicializado e leitura confirmada.");
let local = await readFile(".env.local", "utf8");
const generated = [];
function assign(key, value) {
  const line = new RegExp("^" + key + "=.*$", "m");
  local = line.test(local)
    ? local.replace(line, key + "=" + value)
    : local + "\n" + key + "=" + value + "\n";
}
if (!process.env.SESSION_SECRET)
  assign("SESSION_SECRET", randomBytes(48).toString("base64url"));
for (const [key, label] of [
  ["ADMIN_PASSWORD_HASH", "Senha administrativa"],
  ["INITIAL_GROUP_CODE_HASH", "Código do grupo"],
]) {
  if (process.env[key]) continue;
  const password = randomBytes(18).toString("base64url"),
    salt = randomBytes(18).toString("hex");
  assign(key, salt + "." + scryptSync(password, salt, 64).toString("hex"));
  generated.push([label, password]);
}
await writeFile(".env.local", local, { mode: 0o600 });
for (const [label, password] of generated)
  console.log(label + " (guarde agora):", password);
