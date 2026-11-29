import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Role } from "./model";
const derive = promisify(scrypt);
export const lifetime = 60 * 60 * 24 * 7;
export async function hashPassword(value: string) {
  const salt = randomBytes(18).toString("hex");
  const key = (await derive(value, salt, 64)) as Buffer;
  return salt + "." + key.toString("hex");
}
export async function matchPassword(value: string, hash: string) {
  if (!/^[a-f0-9]{36}\.[a-f0-9]{128}$/.test(hash)) return false;
  const [salt, key] = hash.split(".");
  const actual = (await derive(value, salt, 64)) as Buffer;
  return timingSafeEqual(Buffer.from(key, "hex"), actual);
}
export function issueSession(
  role: Role,
  epoch: number,
  secret: string,
  now = Date.now(),
) {
  const value = [
    role,
    epoch,
    Math.floor(now / 1000) + lifetime,
    randomBytes(12).toString("hex"),
  ].join(".");
  return value + "." + createHmac("sha256", secret).update(value).digest("hex");
}
export function readSession(cookie: string, secret: string, now = Date.now()) {
  const parts = cookie.split(".");
  if (parts.length !== 5) return null;
  const [role, version, exp, , mac] = parts;
  if (
    (role !== "grupo" && role !== "admin") ||
    !/^\d+$/.test(version) ||
    !/^\d+$/.test(exp) ||
    Number(exp) <= now / 1000 ||
    !/^[a-f0-9]{64}$/.test(mac)
  )
    return null;
  const expected = createHmac("sha256", secret)
    .update(parts.slice(0, 4).join("."))
    .digest();
  return timingSafeEqual(expected, Buffer.from(mac, "hex"))
    ? { role: role as Role, version: Number(version) }
    : null;
}
