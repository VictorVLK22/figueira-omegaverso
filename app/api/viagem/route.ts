import { NextRequest, NextResponse } from "next/server";
import { applyChange, InputError } from "@/lib/actions";
import { config, demo, rpc, snapshot } from "@/lib/db";
import { issueSession, lifetime, matchPassword, readSession } from "@/lib/auth";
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
      if (!cfg)
        return reply({ error: "Acesso administrativo em configuração." }, 503);
      const role = b.role;
      if (
        role !== "admin" ||
        typeof b.password !== "string" ||
        b.password.length > 256
      )
        return reply({ error: "Credencial inválida." }, 400);
      if (!(await rpc<boolean>("fig_throttle", { p_bucket: role })))
        return reply({ error: "Muitas tentativas. Aguarde 15 minutos." }, 429);
      const row = await snapshot();
      if (!(await matchPassword(b.password, cfg.admin)))
        return reply({ error: "Credencial inválida." }, 401);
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
    const session = cfg
      ? readSession(request.cookies.get(name)?.value ?? "", cfg.secret)
      : null;

    const row = await snapshot();
    if (session && session.version !== row.epoch)
      return reply({ error: "Sessão encerrada. Entre novamente." }, 401);
    if (b.action === "read") return reply({ data: row.doc, rev: row.rev });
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
    const next = applyChange(row.doc, session?.role ?? "grupo", b);
    const ok = await rpc<boolean>("fig_save", {
      expected_rev: row.rev,
      expected_epoch: row.epoch,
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
