import { motion } from "framer-motion";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Verdict } from "../lib/types";

type Variant = "primary" | "accent" | "ghost" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-white border border-accent hover:bg-[#172d4a]",
  accent: "bg-white text-accent border border-accent hover:bg-paper",
  ghost: "bg-white text-ink border border-mist hover:border-stone hover:bg-paper",
  danger: "bg-brick text-white border border-brick hover:bg-brick/90",
};

export function Button({ variant = "primary", loading, className = "", children, disabled, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-medium transition-colors
        disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner() {
  return <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
}

export function Card({ title, aside, children, className = "" }:
  { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded border border-mist bg-white ${className}`}>
      {(title || aside) && (
        <header className="flex items-center justify-between gap-3 border-b border-mist px-5 py-3">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {aside}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded border border-mist bg-white px-3 py-2 text-sm placeholder:text-stone focus:border-accent focus:outline-none";

type Tone = "neutral" | "ok" | "warn" | "ko" | "info";

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  const tones: Record<Tone, string> = {
    neutral: "border-mist text-muted",
    ok: "border-moss/40 text-moss",
    warn: "border-warn/40 text-warn",
    ko: "border-brick/40 text-brick",
    info: "border-sky/40 text-sky",
  };
  return (
    <span className={`inline-flex items-center rounded-sm border bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Dot({ on }: { on: boolean }) {
  return <span className={`inline-block h-2 w-2 rounded-full ${on ? "bg-moss" : "bg-stone"}`} aria-label={on ? "en ligne" : "hors ligne"} />;
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { void navigator.clipboard?.writeText(value); setDone(true); window.setTimeout(() => setDone(false), 1500); }}
      className="inline-flex items-center gap-3 rounded border border-mist bg-paper px-3 py-1.5 font-mono text-sm hover:border-stone"
      title="Copier"
    >
      {label && <span className="font-sans text-xs text-muted">{label}</span>}
      {value}
      <span className="font-sans text-xs text-accent underline-offset-2 hover:underline">{done ? "Copié" : "Copier"}</span>
    </button>
  );
}

const verdictUi: Record<Verdict, { tone: "ok" | "warn" | "ko"; title: string }> = {
  authentic: { tone: "ok", title: "Authentique" },
  invalid: { tone: "ko", title: "Signature invalide" },
  unknown_key: { tone: "warn", title: "Clé inattendue" },
  unsigned: { tone: "ko", title: "Non signé" },
  replay: { tone: "warn", title: "Rejeu détecté" },
  unconfirmed: { tone: "warn", title: "Expéditeur non confirmé" },
};
const toneBox = {
  ok: "border-l-moss bg-moss/5 text-moss",
  warn: "border-l-warn bg-warn/5 text-warn",
  ko: "border-l-brick bg-brick/5 text-brick",
};

export const verdictTone = (v: Verdict) => verdictUi[v].tone;
export const verdictTitle = (v: Verdict) => verdictUi[v].title;

export function VerdictBanner({ verdict, label }: { verdict: Verdict; label: string }) {
  const ui = verdictUi[verdict];
  return (
    <div className={`rounded border border-mist border-l-4 px-4 py-3 ${toneBox[ui.tone]}`} role="status">
      <p className="flex items-baseline gap-3 text-sm font-semibold">
        {ui.title}
        <span className="font-mono text-[11px] font-normal uppercase tracking-wide opacity-80">{verdict}</span>
      </p>
      <p className="mt-0.5 text-sm text-ink">{label}</p>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 sm:p-10"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        role="dialog" aria-label={title} aria-modal
        className="w-full max-w-5xl rounded border border-mist bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-mist px-5 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          <Button variant="ghost" onClick={onClose} className="!px-3 !py-1.5">Fermer</Button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </motion.div>
  );
}
