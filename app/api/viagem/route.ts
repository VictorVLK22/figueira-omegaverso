import { NextRequest, NextResponse } from "next/server";
import { applyChange, InputError } from "@/lib/actions";
import { config, demo, rpc, snapshot } from "@/lib/db";
import {
  hashPassword,
  issueSession,
  lifetime,
  matchPassword,
  readSession,
} from "@/lib/auth";
import { seed } from "@/lib/model";
const name = "figueira_session";
const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return reply({ error: "Origem inválida." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return reply({ error: "Envie JSON." }, 415);
  try {
    const raw = await request.text();
    if (raw.length > 16000)
      return reply({ error: "Dados muito extensos." }, 413);
    let b;
    try {
      b = JSON.parse(raw);
    } catch {
      return reply({ error: "Dados inválidos." }, 400);
    }
    if (!b || typeof b !== "object")
      return reply({ error: "Dados inválidos." }, 400);
    if (b.action === "logout") {
      const r = reply({ ok: true });
      r.cookies.delete(name);
      return r;
    }
    if (demo()) return reply({ error: "Prévia com dados de exemplo." }, 409);
    const cfg = config();
    if (b.action === "login") {
      const role = b.role;
      if (
        (role !== "grupo" && role !== "admin") ||
        typeof b.password !== "string" ||
        b.password.length > 256
      )
        return reply({ error: "Credencial inválida." }, 400);
      if (!(await rpc<boolean>("fig_throttle", { p_bucket: role })))
        return reply({ error: "Muitas tentativas. Aguarde 15 minutos." }, 429);
      const row = await snapshot();
      if (
        !(await matchPassword(
          b.password,
          role === "admin" ? cfg.admin : (row.group_hash ?? cfg.group),
        ))
      )
        return reply({ error: "Credencial inválida." }, 401);
      if (
        role === "admin" &&
        (await matchPassword(b.password, row.group_hash ?? cfg.group))
      )
        return reply(
          {
            error:
              "Configure credenciais diferentes para o grupo e o administrador.",
          },
          403,
        );
      await rpc("fig_login_success", { p_bucket: role });
      const r = reply({ ok: true });
      r.cookies.set(name, issueSession(role, row.epoch, cfg.secret), {
        path: "/",
        sameSite: "strict",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: lifetime,
      });
      return r;
    }
    const session = readSession(
      request.cookies.get(name)?.value ?? "",
      cfg.secret,
    );
    if (!session) return reply({ error: "Entre novamente." }, 401);
    const row = await snapshot();
    if (session.version !== row.epoch)
      return reply({ error: "Sessão encerrada. Entre novamente." }, 401);
    if (b.action === "read") return reply({ data: row.doc, rev: row.rev });
    if (b.action === "rotate") {
      if (session.role !== "admin")
        return reply({ error: "Acesso administrativo necessário." }, 403);
      const password = b.fields?.password;
      if (
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 128
      )
        return reply({ error: "Use um código de 12 a 128 caracteres." }, 400);
      if (await matchPassword(password, cfg.admin))
        return reply(
          { error: "Escolha um código diferente da senha administrativa." },
          400,
        );
      if (
        !(await rpc("fig_rotate", {
          expected_epoch: row.epoch,
          new_hash: await hashPassword(password),
        }))
      )
        return reply({ error: "O acesso foi alterado. Entre novamente." }, 409);
      const r = reply({ reauth: true });
      r.cookies.delete(name);
      return r;
    }
    if (!Number.isInteger(b.rev) || b.rev !== row.rev)
      return reply(
        {
          error:
            "O grupo atualizou a viagem. Confira os dados e tente novamente.",
          data: row.doc,
          rev: row.rev,
        },
        409,
      );
    const next = applyChange(row.doc, session.role, b);
    const ok = await rpc<boolean>("fig_save", {
      expected_rev: row.rev,
      expected_epoch: session.version,
      new_doc: next,
      archive_old: b.action === "reset",
      previous_defaults: b.action === "reset" ? seed() : null,
    });
    if (!ok)
      return reply(
        {
          error:
            "Outra alteração chegou antes. Recarregue os dados e tente novamente.",
        },
        409,
      );
    if (b.action === "reset") {
      const r = reply({ reauth: true });
      r.cookies.delete(name);
      return r;
    }
    return reply({ data: next, rev: row.rev + 1 });
  } catch (e) {
    return e instanceof InputError
      ? reply({ error: e.message }, 422)
      : reply(
          {
            error:
              "Não foi possível acessar a viagem. Confira a conexão e a configuração do servidor.",
          },
          503,
        );
  }
}
