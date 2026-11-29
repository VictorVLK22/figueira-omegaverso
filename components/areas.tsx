"use client";
import Image from "next/image";
import { useState } from "react";
import {
  House as HouseIcon,
  ShoppingBasket,
  Search,
  Plus,
  Heart,
  Wallet,
  CalendarDays,
  Megaphone,
  MapPin,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import {
  categories,
  stages,
  dateBR,
  division,
  money,
  progress,
  total,
  todaySP,
  normalize,
  type Item,
  type Event,
  type Notice,
  type Task,
  type Issue,
  type Expense,
} from "@/lib/model";
import {
  useTrip,
  Bar,
  Entry,
  Toggle,
  CopyPix,
  Whats,
  Remove,
  Modal,
  type Field,
} from "./shared";
const txt = (
  key: string,
  label: string,
  value = "",
  optional = false,
): Field => ({ key, label, value, optional });
const area = (
  key: string,
  label: string,
  value = "",
  optional = true,
): Field => ({ ...txt(key, label, value, optional), type: "textarea" });
const amount = (key: string, label: string, value = 0): Field => ({
  key,
  label,
  type: "number",
  value: (value / 100).toFixed(2),
  min: "0",
  max: "9999999.99",
  step: "0.01",
});
const count = (key: string, label: string, value: number): Field => ({
  key,
  label,
  value: value || "",
  type: "number",
  min: "1",
  max: "1000",
  step: "1",
});
function Heading({
  title,
  sub,
  icon: Icon,
}: {
  title: string;
  sub: string;
  icon: typeof Heart;
}) {
  return (
    <div className="pageHeading">
      <div className="eyebrow overline">
        <Icon size={16} />
        NOSSA VIAGEM
      </div>
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
  );
}
function itemFields(x?: Item): Field[] {
  return [
    txt("name", "Produto", x?.name),
    {
      key: "qty",
      label: "Quantidade",
      type: "number",
      value: x?.qty ?? 1,
      min: "0.01",
      max: "9999",
      step: "0.01",
    },
    txt("unit", "Unidade de medida", x?.unit ?? "un"),
    {
      key: "category",
      label: "Categoria",
      options: categories,
      value: x?.category,
    },
    area("note", "Observação", x?.note),
  ];
}
export function Market() {
  const { data: d, role, change } = useTrip();
  const [q, query] = useState(""),
    [category, filter] = useState("");
  const m = progress(d.items);
  const rows = d.items.filter(
    (x) =>
      (!category || x.category === category) &&
      normalize(x.name).includes(normalize(q)),
  );
  return (
    <>
      <Heading
        icon={ShoppingBasket}
        title="Mercado coletivo"
        sub="O básico para todo mundo aproveitar a viagem."
      />
      <aside className="callout">
        <h3>COMPRA COLETIVA — SOMENTE O BÁSICO</h3>
        <p>
          A compra do mercado será destinada exclusivamente aos produtos básicos
          e essenciais para o consumo coletivo durante a viagem.
        </p>
        <p>
          Biscoitos recheados, chocolates, doces, salgadinhos, bebidas de
          preferência pessoal e quaisquer outros produtos extras deverão ser
          comprados e levados individualmente.
        </p>
        <p>
          Cada um fica responsável pelas suas preferências. O objetivo da compra
          coletiva é manter o mercado justo e econômico para todos.
        </p>
      </aside>
      <section className="panel">
        <div className="panelHead">
          <div>
            <h2>Lista de compras</h2>
            <p>
              {m.count} de {d.items.length} itens comprados
            </p>
          </div>
          <Entry
            label="Adicionar produto"
            action="item"
            fields={itemFields()}
            style="btn primary"
          >
            <Plus size={16} />
          </Entry>
        </div>
        <Bar value={m.percent} />
        <div className="filters">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Pesquisar produtos"
              placeholder="Pesquisar produto"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <select
            aria-label="Filtrar categoria"
            value={category}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        {rows.map((x) => (
          <div className="listRow" key={x.id}>
            <Toggle
              done={x.done}
              label={
                "Marcar " +
                x.name +
                " como " +
                (x.done ? "pendente" : "comprado")
              }
              onClick={() =>
                change("shoppingCheck", { id: x.id, done: !x.done })
              }
            />
            <div className="grow">
              <h3 className={x.done ? "strike" : ""}>{x.name}</h3>
              <p>
                {x.category}
                {x.note ? " · " + x.note : ""}
              </p>
            </div>
            <Entry
              label={x.qty + " " + x.unit}
              title={"Quantidade de " + x.name}
              action="quantity"
              id={x.id}
              fields={[itemFields(x)[1]]}
              style="mini"
            />
            {role === "admin" && (
              <>
                <Entry
                  label="Editar"
                  action="item"
                  id={x.id}
                  fields={itemFields(x)}
                  style="mini"
                />
                <Remove collection="items" id={x.id} />
              </>
            )}
          </div>
        ))}
        {!rows.length && <p className="empty">Nenhum produto encontrado.</p>}
        <div className="actions">
          <Whats
            label="Compartilhar lista"
            text={
              "Mercado coletivo · Figueira Omegaverso\n" +
              d.items
                .map(
                  (x) =>
                    (x.done ? "✓ " : "□ ") +
                    x.name +
                    " · " +
                    x.qty +
                    " " +
                    x.unit,
                )
                .join("\n")
            }
          />
        </div>
      </section>
    </>
  );
}
function expenseFields(x?: Expense): Field[] {
  return [
    txt("name", "Descrição", x?.name),
    amount("amount", "Valor (R$)", x?.cents),
    { key: "date", label: "Data", type: "date", value: x?.date ?? todaySP() },
  ];
}
export function Split() {
  const { data: d, role } = useTrip();
  const s = d.settings,
    all = total(d),
    share = division(all, s.split);
  const edit = role === "admin";
  return (
    <>
      <Heading
        icon={Wallet}
        title="Rateio do mercado"
        sub="A compra do grupo dividida por igual."
      />
      <div className="tiles">
        {[
          ["Total do mercado", money(all)],
          ["Pessoas no rateio", s.split || "A definir"],
          ["Valor por pessoa", s.split ? money(share.each) : "A definir"],
        ].map(([k, v]) => (
          <div className="panel" key={k}>
            <p>{k}</p>
            <strong className="big">{v}</strong>
          </div>
        ))}
      </div>
      <div className="panel">
        <h2>Acerto do grupo</h2>
        <p>O acerto individual é feito diretamente entre os amigos.</p>
        {!!share.difference && (
          <p>
            A soma das cotas arredondadas fica{" "}
            {money(Math.abs(share.difference))}{" "}
            {share.difference > 0 ? "abaixo" : "acima"} do total. Ajustem essa
            diferença no acerto.
          </p>
        )}
        <p>{s.note}</p>
        <p className="pix">{s.pix || "Chave Pix ainda não configurada."}</p>
        <div className="actions">
          <CopyPix pix={s.pix} />
          <Whats
            text={
              "Rateio do mercado · Total " +
              money(all) +
              " · " +
              s.split +
              " pessoas · " +
              money(share.each) +
              " por pessoa." +
              (share.difference
                ? " Diferença de arredondamento (total menos cotas): " +
                  money(share.difference) +
                  "."
                : "") +
              (s.pix ? " Pix: " + s.pix : "")
            }
          />
          {edit && (
            <Entry
              label="Editar rateio"
              action="split"
              fields={[
                amount("base", "Compra principal (R$)", s.base),
                count("split", "Pessoas no rateio", s.split),
                txt("pix", "Chave Pix", s.pix, true),
                area("note", "Observação", s.note),
              ]}
            />
          )}
        </div>
      </div>
      <section className="panel">
        <div className="panelHead">
          <h2>Despesas coletivas</h2>
          {edit && (
            <Entry
              label="Adicionar compra"
              action="expense"
              fields={expenseFields()}
            />
          )}
        </div>
        <div className="listRow">
          <div className="grow">
            <h3>Compra principal</h3>
          </div>
          <b>{money(s.base)}</b>
        </div>
        {d.expenses.map((e) => (
          <div className="listRow" key={e.id}>
            <div className="grow">
              <h3>{e.name}</h3>
              <p>
                {dateBR(e.date)} · {money(e.cents)}
              </p>
            </div>
            {edit && (
              <>
                <Entry
                  label="Editar"
                  id={e.id}
                  action="expense"
                  fields={expenseFields(e)}
                  style="mini"
                />
                <Remove collection="expenses" id={e.id} />
              </>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
export function Puri() {
  const { data: d, role } = useTrip();
  const s = d.settings;
  const [value, pick] = useState<number | null>(null),
    [open, setOpen] = useState(false);
  return (
    <>
      <div className="puriCover">
        <span className="eyebrow">
          <Heart size={16} /> PARA O PURI
        </span>
        <h1>Um gesto de gratidão ao Puri ❤️</h1>
        <p>Quem sempre cuida da gente também merece ser cuidado.</p>
        <small>Entardecer na Lagoa de Araruama</small>
      </div>
      <div className="twoCols">
        <article className="panel story">
          <h2>Gratidão também faz parte da viagem.</h2>
          <p>
            Quem conhece Figueira e acompanha nossa história por lá sabe o
            quanto o Puri é importante para nossa família.
          </p>
          <p>
            Há muitos anos, ele cuida da casa, nos ajuda quando precisamos e
            está sempre disposto a dar aquele suporte que faz toda a diferença
            quando estamos em Figueira.
          </p>
          <p>
            Sempre com muita dedicação e boa vontade, sem pedir nada em troca.
          </p>
          <p>
            Por isso, queremos aproveitar essa viagem para fazer um gesto de
            agradecimento por tudo que ele representa e por toda a ajuda que nos
            oferece ao longo dos anos.
          </p>
          <p>
            Criamos este espaço para que todos que quiserem possam contribuir
            voluntariamente, com qualquer valor, como uma forma de carinho e
            reconhecimento.
          </p>
          <p>
            Não é uma obrigação, não existe valor mínimo e ninguém precisa se
            sentir pressionado.
          </p>
          <p>
            É simplesmente uma maneira de retribuir um pouquinho de tudo que ele
            faz por nós.
          </p>
          <p>Bora fazer esse gesto especial pelo Puri!</p>
        </article>
        <section className="panel">
          <h2>Contribuição voluntária</h2>
          <strong className="big">{money(s.donation)}</strong>
          <p>arrecadados para o Puri</p>
          {s.goal > 0 && (
            <>
              <Bar
                value={Math.min(100, Math.round((100 * s.donation) / s.goal))}
              />
              <p>Meta coletiva de {money(s.goal)}</p>
            </>
          )}
          <p className="spaced">
            Escolha uma sugestão ou envie o valor que quiser pelo Pix.
          </p>
          <div className="chips">
            {[10, 20, 30, 50, 100].map((x) => (
              <button
                className={"mini " + (value === x ? "selected" : "")}
                aria-pressed={value === x}
                onClick={() => pick(x)}
                key={x}
              >
                R$ {x}
              </button>
            ))}
          </div>
          <button className="btn primary" onClick={() => setOpen(true)}>
            <Heart size={16} />
            Contribuir com carinho
          </button>
          {role === "admin" && (
            <div className="actions">
              <Entry
                label="Configurar arrecadação"
                action="donation"
                fields={[
                  amount("donation", "Total confirmado (R$)", s.donation),
                  { ...amount("goal", "Meta (R$)", s.goal), optional: true },
                  txt(
                    "donationPix",
                    "Chave Pix autorizada",
                    s.donationPix,
                    true,
                  ),
                  txt(
                    "qr",
                    "Caminho privado do QR (/pix/nome.png)",
                    s.qr,
                    true,
                  ),
                ]}
              />
            </div>
          )}
        </section>
      </div>
      {open && (
        <Modal title="Contribuir com carinho" close={() => setOpen(false)}>
          <p>
            {value ? "Sugestão selecionada: " + money(value * 100) + ". " : ""}
            Faça o Pix diretamente no seu banco. A organização atualiza o total
            após a confirmação.
          </p>
          <p className="pix">
            {s.donationPix || "A chave Pix do Puri ainda não foi configurada."}
          </p>
          {s.qr && (
            <Image
              unoptimized
              src={s.qr}
              alt="QR Code Pix autorizado do Puri"
              width={200}
              height={200}
            />
          )}
          <div className="actions">
            <CopyPix pix={s.donationPix} />
          </div>
          <p>Obrigado pelo carinho com o Puri! ❤️</p>
        </Modal>
      )}
    </>
  );
}
function taskFields(x?: Task): Field[] {
  return [
    txt("name", "Tarefa coletiva", x?.name),
    { key: "stage", label: "Etapa", options: stages, value: x?.stage },
  ];
}
function issueFields(admin: boolean, x?: Issue): Field[] {
  return [
    txt("name", "Problema encontrado", x?.name),
    area("note", "Observação de reparo", x?.note),
    ...(admin ? [amount("amount", "Gasto de manutenção (R$)", x?.cents)] : []),
  ];
}
export function House() {
  const { data: d, change, role } = useTrip();
  const p = progress(d.tasks),
    admin = role === "admin";
  return (
    <>
      <Heading
        icon={HouseIcon}
        title="Nossa casa"
        sub="Cada um fazendo sua parte, todo mundo aproveita."
      />
      <p className="callout">
        A casa é de uso coletivo e cuidar dela é responsabilidade de todos.
        Vamos respeitar o espaço e valorizar o trabalho de quem cuida dele
        durante todo o ano.
      </p>
      <div className="panel">
        <div className="panelHead">
          <div>
            <h2>Cuidados da casa</h2>
            <p>
              {p.count} de {d.tasks.length} tarefas concluídas
            </p>
          </div>
          {admin && (
            <Entry label="Nova tarefa" action="task" fields={taskFields()} />
          )}
        </div>
        <Bar value={p.percent} />
        {stages.map((stage) => (
          <details className="group" key={stage} open={stage === stages[0]}>
            <summary>
              {stage}{" "}
              <small>
                {d.tasks.filter((x) => x.stage === stage && x.done).length}/
                {d.tasks.filter((x) => x.stage === stage).length}
              </small>
            </summary>
            {d.tasks
              .filter((x) => x.stage === stage)
              .map((x) => (
                <div className="listRow" key={x.id}>
                  <Toggle
                    done={x.done}
                    label={x.name}
                    onClick={() =>
                      change("taskCheck", { id: x.id, done: !x.done })
                    }
                  />
                  <span className={"grow " + (x.done ? "strike" : "")}>
                    {x.name}
                  </span>
                  {admin && (
                    <>
                      <Entry
                        label="Editar"
                        id={x.id}
                        action="task"
                        fields={taskFields(x)}
                        style="mini"
                      />
                      <Remove collection="tasks" id={x.id} />
                    </>
                  )}
                </div>
              ))}
          </details>
        ))}
      </div>
      <section className="panel">
        <div className="panelHead">
          <h2>Reparos e manutenção</h2>
          <Entry
            label="Registrar problema"
            action="issue"
            fields={issueFields(admin)}
          />
        </div>
        <p>
          Gastos de manutenção:{" "}
          {money(d.issues.reduce((a, x) => a + x.cents, 0))}.
        </p>
        {d.issues.map((x) => (
          <div className="listRow" key={x.id}>
            <div className="grow">
              <h3>{x.name}</h3>
              <p>
                {x.note} · {money(x.cents)}
              </p>
            </div>
            {admin && (
              <>
                <Entry
                  label="Editar"
                  id={x.id}
                  action="issue"
                  fields={issueFields(admin, x)}
                  style="mini"
                />
                <Remove collection="issues" id={x.id} />
              </>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
function eventFields(d: string, x?: Event): Field[] {
  return [
    txt("name", "Atividade", x?.name),
    {
      key: "date",
      label: "Data",
      type: "date",
      value: x?.date ?? (d || todaySP()),
    },
    { key: "time", label: "Horário", type: "time", value: x?.time ?? "14:00" },
    txt("place", "Local", x?.place),
    area("note", "Observação", x?.note),
  ];
}
export function Agenda() {
  const { data: d, role } = useTrip();
  return (
    <>
      <Heading
        icon={CalendarDays}
        title="Programação geral"
        sub="Os encontros e planos de todo o grupo, no horário de Brasília."
      />
      <section className="panel">
        <div className="panelHead">
          <h2>Agenda da viagem</h2>
          {role === "admin" && (
            <Entry
              label="Nova atividade"
              action="event"
              fields={eventFields(d.settings.start)}
            />
          )}
        </div>
        {!d.events.length && (
          <p className="empty">Nenhuma atividade cadastrada.</p>
        )}
        {d.events
          .toSorted((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
          .map((x) => (
            <div className="listRow" key={x.id}>
              <div className="grow">
                <p className="line">
                  <Clock size={14} />
                  {dateBR(x.date)} · {x.time}
                </p>
                <h3>{x.name}</h3>
                <p>{x.place}</p>
                {x.note && <p>{x.note}</p>}
              </div>
              {role === "admin" && (
                <>
                  <Entry
                    label="Editar"
                    id={x.id}
                    action="event"
                    fields={eventFields(d.settings.start, x)}
                    style="mini"
                  />
                  <Remove collection="events" id={x.id} />
                </>
              )}
            </div>
          ))}
      </section>
    </>
  );
}
const houseLabels = {
  address: "Endereço",
  wifi: "Wi-Fi",
  parking: "Estacionamento",
  water: "Abastecimento de água",
  rules: "Regras e orientações da casa",
};
function noticeFields(x?: Notice): Field[] {
  return [
    txt("name", "Título", x?.name),
    txt("kind", "Assunto", x?.kind ?? "Geral"),
    area("note", "Mensagem", x?.note, false),
  ];
}
export function Notices() {
  const { data: d, role } = useTrip();
  const s = d.settings;
  return (
    <>
      <Heading
        icon={Megaphone}
        title="Avisos do grupo"
        sub="As informações da casa e os combinados da viagem."
      />
      <div className="twoCols">
        <section className="panel">
          <div className="panelHead">
            <h2>Mural de avisos</h2>
            {role === "admin" && (
              <Entry
                label="Publicar aviso"
                action="notice"
                fields={noticeFields()}
              />
            )}
          </div>
          {!d.notices.length && <p className="empty">Ainda não há avisos.</p>}
          {d.notices.toReversed().map((x) => (
            <div className="listRow" key={x.id}>
              <div className="grow">
                <small>{x.kind}</small>
                <h3>{x.name}</h3>
                <p>{x.note}</p>
              </div>
              {role === "admin" && (
                <>
                  <Entry
                    label="Editar"
                    id={x.id}
                    action="notice"
                    fields={noticeFields(x)}
                    style="mini"
                  />
                  <Remove collection="notices" id={x.id} />
                </>
              )}
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Informações da casa</h2>
          <p>
            Período: {dateBR(s.start)} – {dateBR(s.end)}
          </p>
          {Object.entries(houseLabels).map(([k, label]) => (
            <div className="info" key={k}>
              <b>{label}</b>
              <p>{s[k as keyof typeof houseLabels] || "A informar"}</p>
            </div>
          ))}
          {s.maps && (
            <a className="btn" target="_blank" rel="noreferrer" href={s.maps}>
              <MapPin size={16} />
              Google Maps
            </a>
          )}
          {role === "admin" && (
            <Entry
              label="Editar informações"
              action="house"
              fields={[
                ...Object.entries(houseLabels).map(([k, l]) =>
                  area(k, l, s[k as keyof typeof houseLabels]),
                ),
                txt("maps", "Link do Google Maps", s.maps, true),
              ]}
            />
          )}
        </section>
      </div>
      <p className="callout">
        Cada participante é responsável pelos seus pertences, produtos de uso
        pessoal, alimentos extras e demais necessidades individuais.
      </p>
    </>
  );
}
export function Admin() {
  const { data: d, role, go, demo } = useTrip();
  const s = d.settings;
  return (
    <>
      <Heading
        title="Administração"
        icon={SlidersHorizontal}
        sub="Configurações e organização coletiva da viagem."
      />
      {role !== "admin" ? (
        <div className="panel">
          <h2>Acesso administrativo</h2>
          <p>
            Saia do acesso do grupo e entre com a credencial de administrador.
          </p>
        </div>
      ) : (
        <>
          <div className="panel">
            <h2>Configurações da viagem</h2>
            <p>
              {dateBR(s.start)} – {dateBR(s.end)} · {s.people || 0}{" "}
              participantes
            </p>
            <div className="actions">
              <Entry
                label="Datas e participantes"
                action="trip"
                fields={[
                  {
                    key: "start",
                    label: "Chegada",
                    type: "date",
                    value: s.start,
                  },
                  { key: "end", label: "Retorno", type: "date", value: s.end },
                  count("people", "Participantes", s.people),
                ]}
              />
              {!demo && (
                <Entry
                  label="Alterar código do grupo"
                  action="rotate"
                  fields={[
                    {
                      key: "password",
                      label: "Novo código (12 caracteres ou mais)",
                      type: "password",
                    },
                  ]}
                />
              )}
            </div>
          </div>
          <div className="panel">
            <h2>Gerenciar a viagem</h2>
            <div className="actions">
              {(
                [
                  ["mercado", "Mercado"],
                  ["rateio", "Despesas e Pix"],
                  ["puri", "Arrecadação e Pix"],
                  ["casa", "Tarefas e reparos"],
                  ["programacao", "Programação"],
                  ["avisos", "Avisos e endereço"],
                ] as const
              ).map(([id, title]) => (
                <button className="btn" onClick={() => go(id)} key={id}>
                  {title}
                </button>
              ))}
            </div>
          </div>
          <div className="panel">
            <h2>Próxima viagem</h2>
            <p>
              {demo
                ? "Na prévia, reiniciar restaura a lista básica nesta aba."
                : "Arquive os dados atuais e comece uma viagem com a lista básica e os checklists iniciais. As sessões atuais serão encerradas."}
            </p>
            <div className="actions">
              <Entry
                label={demo ? "Reiniciar prévia" : "Arquivar e reiniciar"}
                action="reset"
                fields={[txt("confirm", "Digite ARQUIVAR para confirmar")]}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}
