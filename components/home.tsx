"use client";
import { useState, useSyncExternalStore } from "react";
import {
  MapPin,
  CalendarDays,
  UsersRound,
  Hourglass,
  ShoppingBasket,
  Wallet,
  Heart,
  House,
  Sunset,
  Speaker,
  ChevronRight,
  CalendarClock,
  Image as Picture,
  Waves,
} from "lucide-react";
import { brand } from "@/lib/brand";
import {
  daysUntil,
  todaySP,
  dateBR,
  money,
  progress,
  total,
  division,
  type Section,
} from "@/lib/model";
import { Bar, useTrip } from "./shared";
const pictures = [
  ["por-do-sol-figueira.webp", "Pôr do sol na Praia de Figueira"],
  [
    "por-do-sol-praia-grande.webp",
    "Pôr do sol na Praia Grande, Arraial do Cabo",
  ],
  ["massambaba.webp", "Praia de Massambaba, Figueira"],
  ["lagoa.webp", "Entardecer na Lagoa de Araruama"],
  ["figueira.webp", "Praia em Figueira"],
];
const clockSubscribe = (notify: () => void) => {
  const i = setInterval(notify, 60000);
  return () => clearInterval(i);
};
export function Home() {
  const { data: d, go } = useTrip();
  const [photo, setPhoto] = useState(0);
  const now = useSyncExternalStore(clockSubscribe, todaySP, () => "");
  const s = d.settings,
    market = progress(d.items);
  const left = now && s.start ? daysUntil(s.start, now) : null;
  const countdown =
    left === null
      ? "A definir"
      : left > 0
        ? String(left)
        : s.end >= now
          ? "Na praia"
          : "Encerrada";
  const cards = [
    {
      page: "mercado",
      title: "Mercado",
      icon: ShoppingBasket,
      tone: "aqua",
      value: market.count + " de " + d.items.length,
      note: "itens comprados",
      progress: market.percent,
    },
    {
      page: "rateio",
      title: "Rateio",
      icon: Wallet,
      tone: "blue",
      value: money(division(total(d), s.split).each),
      note: "por pessoa",
      foot: "Total de " + money(total(d)),
    },
    {
      page: "puri",
      title: "Chegar junto com nosso amigo",
      icon: Heart,
      tone: "rose",
      value: money(s.donation),
      note: "em contribuições para o Puri",
      foot: s.goal ? "Meta de " + money(s.goal) : "Contribuição voluntária",
    },
    {
      page: "casa",
      title: "Nossa casa",
      icon: House,
      tone: "amber",
      value: money(d.issues.reduce((sum, issue) => sum + issue.cents, 0)),
      note: "em manutenção",
      foot:
        d.issues.length === 1 ? "1 registro" : d.issues.length + " registros",
    },
  ] as const;
  const events = d.events.toSorted((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  const visible = events.filter((e) => !now || e.date >= now).slice(0, 2);
  return (
    <>
      <section
        aria-label={brand}
        className="hero"
        style={{ backgroundImage: "url('/fotos/" + pictures[photo][0] + "')" }}
      >
        <div className="eyebrow location">
          <MapPin size={15} />
          FIGUEIRA · ARRAIAL DO CABO, RJ
        </div>
        <h1>
          Figueira <i>Omegaverso</i>
        </h1>
        <p>Sol, mar, amizade e boas histórias.</p>
        <div className="heroMeta">
          <a
            className="heroMap"
            href="https://www.google.com/maps/place/R.+Manoel+Coelho,+20+-+Figueira,+Arraial+do+Cabo+-+RJ,+28930-000/@-22.944208,-42.1822799,17z/data=!3m1!4b1!4m6!3m5!1s0x97144bd2718a2f:0x790bc3c38a108dbd!8m2!3d-22.944213!4d-42.179705!16s%2Fg%2F11f3nj3wrj?hl=pt-BR"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir Rua Manoel Coelho, 20, no Google Maps"
          >
            <MapPin size={16} aria-hidden="true" />
            Rua Manoel Coelho, 20 · Ver mapa
          </a>
          <span>
            <CalendarDays size={16} />
            {s.start
              ? dateBR(s.start) + " – " + dateBR(s.end)
              : "Datas a definir"}
          </span>
          <span>
            <UsersRound size={16} />
            {s.people ? s.people + " amigos" : "Grupo a definir"}
          </span>
        </div>
        <button
          className="photoButton"
          aria-label="Trocar fotografia"
          title="Trocar fotografia"
          onClick={() => setPhoto((photo + 1) % pictures.length)}
        >
          <Picture size={16} />
          <span>
            {photo + 1} / {pictures.length}
          </span>
        </button>
        <div className="countbox heroGlass">
          <span>
            <Hourglass size={15} /> Contagem regressiva
          </span>
          <strong>
            {countdown}
            {left !== null && left > 0 && <small> dias</small>}
          </strong>
        </div>
        <span className="photoLabel">{pictures[photo][1]}</span>
      </section>
      <div className="sectionTitle overviewTitle">
        <div>
          <p className="eyebrow overline">
            <Waves size={15} /> PAINEL DO GRUPO
          </p>
          <h2>Resumo da viagem</h2>
        </div>
        <p className="tagline">
          <Sunset size={18} />
          Menos preocupação, mais praia.
        </p>
      </div>
      <div className="cards">
        {cards.map((c) => (
          <button
            className={"metric " + c.tone}
            key={c.page}
            onClick={() => go(c.page)}
          >
            <div className="metricTop">
              <span className="tileIcon">
                <c.icon size={22} />
              </span>
              <ChevronRight size={17} />
            </div>
            <h3>{c.title}</h3>
            <strong>{c.value}</strong>
            <p>{c.note}</p>
            <div className="metricFoot">
              {"progress" in c ? (
                <Bar value={c.progress} />
              ) : (
                <small>{c.foot}</small>
              )}
            </div>
          </button>
        ))}
      </div>
      <div className="dashboardLower">
        <section className="panel">
          <div className="panelHead">
            <div className="line">
              <CalendarClock size={21} />
              <h2>Programação</h2>
            </div>
            <button className="link" onClick={() => go("programacao")}>
              Ver agenda
            </button>
          </div>
          {visible.length ? (
            visible.map((e) => (
              <div className="previewRow" key={e.id}>
                <span className="dateTile">
                  <small>
                    {new Intl.DateTimeFormat("pt-BR", {
                      month: "short",
                      timeZone: "UTC",
                    })
                      .format(new Date(e.date))
                      .replace(".", "")}
                  </small>
                  <b>{e.date.slice(-2)}</b>
                </span>
                <div>
                  <h3>{e.name}</h3>
                  <p>
                    {e.time} · {e.place}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="empty">
              Nenhum plano coletivo agendado para os próximos dias.
            </p>
          )}
        </section>
        <section className="panel">
          <div className="panelHead">
            <div className="line">
              <Speaker size={21} />
              <h2>Avisos do grupo</h2>
            </div>
            <button className="link" onClick={() => go("avisos")}>
              Ver todos
            </button>
          </div>
          {d.notices.length ? (
            d.notices
              .slice(-2)
              .reverse()
              .map((n) => (
                <div className="previewRow" key={n.id}>
                  <span className="noticeIcon">
                    <Speaker size={17} />
                  </span>
                  <div>
                    <h3>{n.name}</h3>
                    <p>{n.note}</p>
                  </div>
                </div>
              ))
          ) : (
            <p className="empty">
              Os avisos publicados para o grupo aparecem aqui.
            </p>
          )}
        </section>
      </div>
      <div className="allLinks">
        {(
          [
            "mercado",
            "rateio",
            "puri",
            "casa",
            "programacao",
            "avisos",
            "administracao",
          ] as Section[]
        ).map((v, i) => (
          <button className="btn" onClick={() => go(v)} key={v}>
            {
              [
                "Mercado",
                "Rateio",
                "Para o Puri",
                "Nossa casa",
                "Programação",
                "Avisos",
                "Administração",
              ][i]
            }
          </button>
        ))}
      </div>
    </>
  );
}
