"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X, Check, Copy, MessageCircle, Trash2 } from "lucide-react";
import type { Trip, Role, Section, Collection } from "@/lib/model";
export type Fields = Record<string, string | boolean>;
export type Store = {
  message: string;
  data: Trip;
  role: Role;
  demo: boolean;
  busy: boolean;
  change: (action: string, fields: Fields) => Promise<boolean>;
  go: (page: Section) => void;
  say: (text: string) => void;
};
export const Context = createContext<Store | null>(null);
export const useTrip = () => useContext(Context)!;
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { message } = useTrip();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      className="dialog"
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="panelHead">
          <h2>{title}</h2>
          <button
            type="button"
            className="iconBtn"
            aria-label="Fechar"
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        {children}
        {message && (
          <p className="feedback" role="status">
            {message}
          </p>
        )}
      </div>
    </dialog>
  );
}
export type Field = {
  key: string;
  label: string;
  value?: string | number;
  type?: string;
  options?: readonly string[];
  optional?: boolean;
  min?: string;
  max?: string;
  step?: string;
};
export function Entry({
  label,
  title = label,
  action,
  fields,
  id,
  style = "btn",
  children,
}: {
  label: string;
  title?: string;
  action: string;
  fields: Field[];
  id?: string;
  style?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { change, busy } = useTrip();
  return (
    <>
      <button type="button" className={style} onClick={() => setOpen(true)}>
        {children}
        {label}
      </button>
      {open && (
        <Modal title={title} close={() => setOpen(false)}>
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = Object.fromEntries(
                new FormData(e.currentTarget),
              ) as Fields;
              if (id) f.id = id;
              if (await change(action, f)) setOpen(false);
            }}
          >
            {fields.map((f) => (
              <label key={f.key}>
                {f.label}
                {f.optional ? " (opcional)" : ""}
                {f.options ? (
                  <select name={f.key} defaultValue={f.value ?? f.options[0]}>
                    {f.options.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    name={f.key}
                    required={!f.optional}
                    defaultValue={f.value}
                    maxLength={1200}
                  />
                ) : (
                  <input
                    name={f.key}
                    type={f.type ?? "text"}
                    defaultValue={f.value}
                    required={!f.optional}
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    maxLength={f.type === "password" ? 128 : 1200}
                    autoComplete={
                      f.type === "password" ? "new-password" : "off"
                    }
                  />
                )}
              </label>
            ))}
            <button className="btn primary" disabled={busy}>
              {busy ? "Salvando…" : "Salvar"}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
export function Remove({
  collection,
  id,
}: {
  collection: Collection;
  id: string;
}) {
  const { change, busy } = useTrip();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="iconBtn"
        aria-label="Remover registro"
        onClick={() => setOpen(true)}
      >
        <Trash2 size={16} />
      </button>
      {open && (
        <Modal title="Remover este registro?" close={() => setOpen(false)}>
          <p>O registro será removido da viagem do grupo.</p>
          <div className="actions">
            <button className="btn" onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button
              disabled={busy}
              className="btn danger"
              onClick={async () => {
                if (await change("remove", { collection, id })) setOpen(false);
              }}
            >
              Remover
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function CopyPix({ pix }: { pix: string }) {
  const { say } = useTrip();
  return (
    <button
      className="btn"
      disabled={!pix}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(pix);
          say("Chave Pix copiada.");
        } catch {
          say("Selecione a chave Pix e copie manualmente.");
        }
      }}
    >
      <Copy size={16} />
      Copiar Pix
    </button>
  );
}
export function Whats({
  text,
  label = "Compartilhar",
}: {
  text: string;
  label?: string;
}) {
  return (
    <a
      className="btn"
      target="_blank"
      rel="noopener noreferrer"
      href={"https://wa.me/?text=" + encodeURIComponent(text)}
    >
      <MessageCircle size={16} />
      {label}
    </a>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div
      className="bar"
      role="progressbar"
      aria-label="Progresso"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <i style={{ width: value + "%" }} />
    </div>
  );
}
export function Toggle({
  done,
  onClick,
  label,
}: {
  done: boolean;
  onClick: () => void;
  label: string;
}) {
  const { busy } = useTrip();
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={label}
      aria-pressed={done}
      className={"toggle " + (done ? "checked" : "")}
      onClick={onClick}
    >
      {done && <Check size={15} />}
    </button>
  );
}
