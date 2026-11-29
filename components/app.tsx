"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Waves,
  LayoutGrid,
  ShoppingBasket,
  House as HouseMark,
  CalendarDays,
  Bell,
  Menu,
  X,
  Heart,
  Wallet,
  Settings,
  LogOut,
  Shell,
  Sunset,
  LoaderCircle,
  UserRound,
  MapPin,
} from "lucide-react";
import { brand } from "@/lib/brand";
import { sections, type Role, type Section, type Trip } from "@/lib/model";
import { applyChange } from "@/lib/actions";
import { Home } from "./home";
import { Market, House, Split, Puri, Agenda, Notices, Admin } from "./areas";
import { Context, Modal, type Fields } from "./shared";
const nav = {
  inicio: ["Visão geral", LayoutGrid],
  mercado: ["Mercado", ShoppingBasket],
  casa: ["Nossa casa", HouseMark],
  programacao: ["Programação", CalendarDays],
  rateio: ["Rateio", Wallet],
  puri: ["Para o Puri", Heart],
  avisos: ["Avisos", Bell],
  administracao: ["Administração", Settings],
} as const;
async function api(body: unknown) {
  const r = await fetch("/api/viagem", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { r, json: await r.json() };
}
export function Gate({
  configured,
  unavailable = false,
}: {
  configured: boolean;
  unavailable?: boolean;
}) {
  const [error, setError] = useState(""),
    [busy, pending] = useState(false);
  return (
    <main className="gate">
      <div className="loginCard">
        <div className="brandmark">
          <Waves />
        </div>
        <p className="eyebrow overline">
          <MapPin size={14} /> FIGUEIRA · RJ
        </p>
        <h1>{brand}</h1>
        <p>Sol, mar, amizade e boas histórias.</p>
        {configured && !unavailable ? (
          <>
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                const password = new FormData(e.currentTarget).get("password");
                pending(true);
                setError("");
                try {
                  const { r, json } = await api({
                    action: "login",
                    role: "admin",
                    password,
                  });
                  if (!r.ok) throw Error(json.error);
                  history.replaceState(null, "", "/#administracao");
                  location.reload();
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Falha ao entrar.",
                  );
                  pending(false);
                }
              }}
            >
              <label>
                Senha administrativa
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  maxLength={256}
                />
              </label>
              <button className="btn primary" disabled={busy}>
                {busy ? "Entrando…" : "Entrar na viagem"}
              </button>
            </form>
          </>
        ) : (
          <div className="callout">
            <h3>
              {unavailable ? "Conexão indisponível" : "Acesso em preparação"}
            </h3>
            <p>
              {unavailable
                ? "Tente abrir a viagem novamente em instantes."
                : "O organizador precisa concluir a configuração do acesso coletivo."}
            </p>
            {unavailable && (
              <button className="btn" onClick={() => location.reload()}>
                Tentar novamente
              </button>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
export function TripApp({
  initial,
  revision,
  offline = false,
  role,
  demo,
}: {
  initial: Trip;
  revision: number;
  offline?: boolean;
  role: Role;
  demo: boolean;
}) {
  const [data, setData] = useState(initial),
    [rev, setRev] = useState(revision),
    [page, setPage] = useState<Section>("inicio"),
    [more, setMore] = useState(false),
    [account, setAccount] = useState(false),
    [busy, pending] = useState(false),
    [message, say] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1) as Section;
      setPage(sections.includes(hash) ? hash : "inicio");
      setMore(false);
      setAccount(false);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    document.title = (page === "inicio" ? "" : nav[page][0] + " · ") + brand;
  }, [page]);
  useEffect(() => {
    if (!message) return;
    const i = setTimeout(() => say(""), 6500);
    return () => clearTimeout(i);
  }, [message]);
  const go = useCallback((s: Section) => {
    setPage(s);
    setMore(false);
    setAccount(false);
    location.hash = s;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  async function change(action: string, fields: Fields) {
    if (offline) {
      say("Aguarde a conexão com o banco e recarregue para salvar.");
      return false;
    }
    if (lock.current) return false;
    lock.current = true;
    pending(true);
    say("");
    try {
      if (demo) {
        setData(applyChange(data, role, { action, fields }));
        say("Alteração aplicada à prévia.");
        return true;
      }
      const { r, json } = await api({ action, fields, rev });
      if (json.data) {
        setData(json.data);
        setRev(json.rev);
      }
      if (r.status === 401 || json.reauth) {
        location.reload();
        return false;
      }
      if (!r.ok) {
        if (r.status === 409 && !json.data) {
          const fresh = await api({ action: "read" });
          if (fresh.r.ok) {
            setData(fresh.json.data);
            setRev(fresh.json.rev);
          }
        }
        throw Error(json.error);
      }
      say("Alteração salva para o grupo.");
      return true;
    } catch (e) {
      say(e instanceof Error ? e.message : "Não foi possível salvar.");
      return false;
    } finally {
      pending(false);
      lock.current = false;
    }
  }
  const link = (s: Section) => {
    const [label, Icon] = nav[s];
    return (
      <button
        aria-current={s === page ? "page" : undefined}
        className={"navItem " + (s === page ? "active" : "")}
        key={s}
        onClick={() => go(s)}
      >
        <Icon size={17} />
        {label}
      </button>
    );
  };
  const screens = {
    inicio: Home,
    mercado: Market,
    casa: House,
    rateio: Split,
    puri: Puri,
    programacao: Agenda,
    avisos: Notices,
    administracao: Admin,
  };
  const Screen = screens[page];
  return (
    <Context.Provider
      value={{ data, role, demo, busy, change, go, say, message }}
    >
      <a className="skip" href="#conteudo">
        Ir ao conteúdo
      </a>
      <header className="top">
        <div className="wrap topinner">
          <button className="brand" onClick={() => go("inicio")}>
            <span className="brandmark">
              <Waves size={23} />
            </span>
            {brand}
          </button>
          <nav className="desktopNav" aria-label="Principal">
            {(["inicio", "mercado", "casa", "programacao"] as Section[]).map(
              link,
            )}
            <button className="navItem" onClick={() => setMore(true)}>
              <Menu size={17} />
              Mais
            </button>
          </nav>
          <div className="headerActions">
            <button
              className="iconBtn"
              aria-label="Avisos do grupo"
              onClick={() => go("avisos")}
            >
              <Bell size={19} />
            </button>
            <button
              className="avatar"
              aria-label="Opções de acesso"
              onClick={() => setAccount(true)}
            >
              <UserRound size={18} />
            </button>
          </div>
        </div>
      </header>
      <main id="conteudo" className="wrap content">
        {offline && (
          <aside className="callout" role="status">
            Você está vendo a lista inicial. Os dados compartilhados e as
            edições estarão disponíveis quando o banco conectar.{" "}
            <button className="link" onClick={() => location.reload()}>
              Atualizar
            </button>
          </aside>
        )}
        <Screen />
      </main>
      <footer className="wrap footer">
        <span>
          <Sunset size={17} /> Feito para amigos, boas histórias e dias
          inesquecíveis em Figueira. 🌅
        </span>
        <div>
          {demo && (
            <button className="link" onClick={() => setAccount(true)}>
              Prévia demonstrativa
            </button>
          )}
          <a href="/fotos/creditos.html" target="_blank" rel="noreferrer">
            Créditos das fotos
          </a>
        </div>
      </footer>
      <nav className="bottomNav" aria-label="Menu do celular">
        {(["inicio", "mercado", "casa", "programacao"] as Section[]).map(link)}
        <button
          className={
            "navItem " +
            (!["inicio", "mercado", "casa", "programacao"].includes(page)
              ? "active"
              : "")
          }
          onClick={() => setMore(true)}
        >
          <Menu size={17} />
          Mais
        </button>
      </nav>
      {more && (
        <Modal title="Explorar a viagem" close={() => setMore(false)}>
          <div className="menuGrid">{sections.map(link)}</div>
        </Modal>
      )}
      {account && (
        <Modal
          title={demo ? "Prévia demonstrativa" : "Acesso à viagem"}
          close={() => setAccount(false)}
        >
          <p>
            {demo
              ? "Você está explorando dados fictícios. As alterações nesta aba duram até a página ser recarregada."
              : "Você entrou como " +
                (role === "admin" ? "administrador." : "participante.")}
          </p>
          <div className="actions">
            <button className="btn" onClick={() => go("administracao")}>
              <Settings size={16} />
              Administração
            </button>
            {!demo && role === "admin" && (
              <button
                className="btn"
                onClick={async () => {
                  try {
                    const { r } = await api({ action: "logout" });
                    if (!r.ok) throw Error();
                    location.reload();
                  } catch {
                    say("Não foi possível sair. Tente novamente.");
                  }
                }}
              >
                <LogOut size={16} />
                Sair
              </button>
            )}
          </div>
        </Modal>
      )}
      {(message || busy) && (
        <div className="toast" role="status">
          {busy ? <LoaderCircle size={16} /> : <Shell size={16} />}{" "}
          {busy ? "Salvando…" : message}
          <button aria-label="Dispensar" onClick={() => say("")}>
            <X size={14} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
