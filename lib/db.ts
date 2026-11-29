import "server-only";
import { seed, type Trip } from "./model";
import { tursoConnection, tursoOperation } from "./turso";
const tursoConfigured = () =>
  Boolean(process.env.TURSO_DATABASE_URL || process.env.TURSO_AUTH_TOKEN);
export const demo = () =>
  process.env.DEMO_MODE === "true" &&
  !tursoConfigured() &&
  !process.env.SUPABASE_URL &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY;
function databaseConfig() {
  const url = tursoConfigured()
      ? process.env.TURSO_DATABASE_URL
      : process.env.SUPABASE_URL,
    key = tursoConfigured()
      ? process.env.TURSO_AUTH_TOKEN
      : process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw Error("Banco sem configuração.");
  return { url, key };
}
export function config() {
  const secret = process.env.SESSION_SECRET,
    admin = process.env.ADMIN_PASSWORD_HASH;
  if (!secret || secret.length < 32 || !admin) return null;
  return { secret, admin };
}
export async function rpc<T>(
  name: string,
  body: Record<string, unknown>,
): Promise<T> {
  const { url, key } = databaseConfig();
  if (tursoConfigured())
    return (await tursoOperation(tursoConnection(url, key), name, body)) as T;
  const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: key,
      ...(key.startsWith("sb_secret_")
        ? {}
        : { Authorization: "Bearer " + key }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new Error("Banco indisponível.");
  return r.json();
}
export type Snapshot = {
  doc: Trip | null;
  rev: number;
  epoch: number;
  group_hash: string | null;
};
export async function snapshot() {
  const row = await rpc<Snapshot>("fig_read", {});
  return { ...row, doc: row.doc ?? seed() };
}
