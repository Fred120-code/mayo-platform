import { motion } from "framer-motion";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Verdict } from "../lib/types";

type Variant = "primary" | "accent" | "ghost" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink/90",
  accent: "bg-accent text-white hover:bg-accent/90",
  ghost: "bg-white text-ink border border-mist hover:border-stone",
  danger: "bg-brick text-white hover:bg-brick/90",
};

export function Button({ variant = "primary", loading, className = "", children, disabled, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition
        active:scale-[.98] disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
}

export function Card({ title, aside, children, className = "" }:
  { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-mist bg-white p-7 shadow-card ${className}`}>
      {(title || aside) && (
        <header className="mb-5 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-semibold tracking-tight">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-mist bg-paper px-4 py-3 text-sm placeholder:text-stone focus:border-ink";

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "ok" | "warn" | "ko" | "info"; children: ReactNode }) {
  const tones = {
    neutral: "bg-mist text-ink", ok: "bg-moss/15 text-moss", warn: "bg-accent/15 text-accent",
    ko: "bg-brick/15 text-brick", info: "bg-sky/15 text-sky",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Dot({ on }: { on: boolean }) {
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${on ? "bg-moss" : "bg-stone"}`} aria-label={on ? "en ligne" : "hors ligne"} />;
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { void navigator.clipboard?.writeText(value); setDone(true); window.setTimeout(() => setDone(false), 1500); }}
      className="inline-flex items-center gap-2 rounded-xl border border-mist bg-paper px-3 py-2 font-mono text-sm hover:border-stone"
      title="Copier"
    >
      {label && <span className="font-sans text-xs text-muted">{label}</span>}
      {value}
      <span className="font-sans text-xs text-accent">{done ? "copié" : "copier"}</span>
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
const toneBg = { ok: "bg-moss", warn: "bg-accent", ko: "bg-brick" };

export const verdictTone = (v: Verdict) => verdictUi[v].tone;
export const verdictTitle = (v: Verdict) => verdictUi[v].title;

export function VerdictBanner({ verdict, label }: { verdict: Verdict; label: string }) {
  const ui = verdictUi[verdict];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={`rounded-2xl px-5 py-4 text-white ${toneBg[ui.tone]}`}
      role="status"
    >
      <p className="font-semibold">{ui.title}</p>
      <p className="mt-0.5 text-sm text-white/90">{label}</p>
    </motion.div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm sm:p-10"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <motion.div
        role="dialog" aria-label={title} aria-modal
        className="w-full max-w-5xl rounded-3xl bg-paper p-7 shadow-card"
        initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <Button variant="ghost" onClick={onClose} className="!px-4 !py-2">Fermer</Button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
