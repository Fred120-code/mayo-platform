import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

/* ---------- Titres avec ancre ---------- */

function Anchor({ id }: { id: string }) {
  return (
    <a href={`#${id}`} aria-label="Lien vers cette section"
      className="ml-2 font-normal text-stone no-underline opacity-0 transition-opacity hover:text-accent group-hover:opacity-100">
      #
    </a>
  );
}

export function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id} className="group">{children}<Anchor id={id} /></h2>;
}

export function H3({ id, children }: { id: string; children: ReactNode }) {
  return <h3 id={id} className="group">{children}<Anchor id={id} /></h3>;
}

/** Formule ou variable mathématique en ligne. */
export function M({ children }: { children: ReactNode }) {
  return <span className="math">{children}</span>;
}

/* ---------- Encadrés ---------- */

type CalloutType = "note" | "tip" | "warn" | "danger";
const CALLOUT: Record<CalloutType, { label: string; box: string; icon: ReactNode }> = {
  note: {
    label: "Note",
    box: "border-sky/30 bg-sky/[0.04] [&_.c-icon]:text-sky",
    icon: <path d="M8 7v4M8 5h.01M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" />,
  },
  tip: {
    label: "À retenir",
    box: "border-moss/30 bg-moss/[0.04] [&_.c-icon]:text-moss",
    icon: <path d="m4.5 8.5 2.2 2.2L11.5 5.5M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" />,
  },
  warn: {
    label: "Attention",
    box: "border-warn/30 bg-warn/[0.05] [&_.c-icon]:text-warn",
    icon: <path d="M8 6v3M8 11.5h.01M6.9 2.2 1.2 12.1A1.3 1.3 0 0 0 2.3 14h11.4a1.3 1.3 0 0 0 1.1-1.9L9.1 2.2a1.3 1.3 0 0 0-2.2 0Z" />,
  },
  danger: {
    label: "Limite",
    box: "border-brick/30 bg-brick/[0.04] [&_.c-icon]:text-brick",
    icon: <path d="M5.5 5.5l5 5m0-5-5 5M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" />,
  },
};

export function Callout({ type = "note", title, children }: { type?: CalloutType; title?: string; children: ReactNode }) {
  const c = CALLOUT[type];
  return (
    <div className={`flex gap-3 rounded-md border px-4 py-3.5 text-[14px] leading-6 ${c.box}`}>
      <svg viewBox="0 0 16 16" className="c-icon mt-[3px] h-4 w-4 shrink-0" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{c.icon}</svg>
      <div className="min-w-0 [&>p+p]:mt-2">
        <p className="font-semibold text-ink">{title ?? c.label}</p>
        <div className="mt-0.5 text-ink/80 [&>p+p]:mt-2">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Bloc de code ---------- */

export function CodeBlock({ code, title, lang }: { code: string; title?: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* presse-papiers indisponible */ }
  }
  return (
    <div className="not-prose overflow-hidden rounded-md border border-[#1e293b] bg-[#0b1220]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-slate-400">
        <span className="font-mono">{title ?? lang ?? "terminal"}</span>
        <button onClick={() => void copy()} className="rounded px-2 py-0.5 font-medium text-slate-300 hover:bg-white/10 hover:text-white">
          {copied ? "Copié" : "Copier"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-6 text-slate-100"><code>{code}</code></pre>
    </div>
  );
}

/* ---------- Figure (schéma) ---------- */

export function Figure({ caption, children, wide = 640 }: { caption?: ReactNode; children: ReactNode; wide?: number }) {
  return (
    <figure className="not-prose">
      <div className="overflow-x-auto rounded-md border border-mist bg-white
        bg-[radial-gradient(circle,#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
        <div className="mx-auto p-5" style={{ minWidth: wide }}>{children}</div>
      </div>
      {caption && <figcaption className="mt-2.5 text-center text-[13px] text-muted">{caption}</figcaption>}
    </figure>
  );
}

/* ---------- Étapes numérotées ---------- */

export function Steps({ children }: { children: ReactNode }) {
  return <ol className="not-prose relative ml-3 list-none border-l border-mist pl-0 [counter-reset:step]">{children}</ol>;
}

export function Step({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <li className="relative pb-8 pl-8 last:pb-0 [counter-increment:step]
      before:absolute before:-left-3 before:top-0 before:flex before:h-6 before:w-6 before:items-center before:justify-center
      before:rounded-full before:border before:border-mist before:bg-white before:font-mono before:text-xs before:font-medium
      before:text-ink before:content-[counter(step)]">
      <p className="font-semibold leading-6 text-ink">{title}</p>
      {children && <div className="mt-2 space-y-3 text-[14.5px] leading-7 text-ink/85">{children}</div>}
    </li>
  );
}

/* ---------- Cartes ---------- */

export function Cards({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`not-prose grid gap-3 sm:grid-cols-2 ${cols === 3 ? "lg:grid-cols-3" : ""}`}>{children}</div>;
}

export function LinkCard({ to, title, children, icon }: { to: string; title: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <Link to={to} className="group block rounded-md border border-mist bg-white p-4 transition-colors hover:border-stone hover:bg-paper/60">
      <div className="flex items-center gap-2.5">
        {icon && <span className="flex h-7 w-7 items-center justify-center rounded border border-mist bg-paper text-accent">{icon}</span>}
        <p className="font-semibold text-ink">{title}</p>
        <span className="ml-auto text-stone transition-transform group-hover:translate-x-0.5 group-hover:text-ink">→</span>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">{children}</p>
    </Link>
  );
}

export function InfoCard({ title, value, children }: { title: string; value?: ReactNode; children?: ReactNode }) {
  return (
    <div className="rounded-md border border-mist bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{title}</p>
      {value && <p className="mt-1.5 font-mono text-xl font-medium text-ink">{value}</p>}
      {children && <div className="mt-1.5 text-sm leading-6 text-muted">{children}</div>}
    </div>
  );
}

/* ---------- Icônes de trait ---------- */

const ICONS = {
  book: "M3 2.5h6.5A2.5 2.5 0 0 1 12 5v9a2 2 0 0 0-2-2H3zM12 5a2.5 2.5 0 0 1 2.5-2.5H13",
  key: "M10 2a4 4 0 1 1-3.6 5.8L2 12.2V14h2v-1.5h1.5V11l1.3-1.3A4 4 0 0 1 10 2Zm1 3h.01",
  grid: "M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z",
  users: "M6 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-4.5 7a4.5 4.5 0 0 1 9 0M11 2.2a2.5 2.5 0 0 1 0 4.6M12.5 9.5a4.5 4.5 0 0 1 2 4.5",
  shield: "M8 1.5 2.5 3.5v4c0 3.3 2.3 6 5.5 7 3.2-1 5.5-3.7 5.5-7v-4z",
  flask: "M6 1.5h4M6.5 1.5v4L2.3 12.6A1.3 1.3 0 0 0 3.4 14.5h9.2a1.3 1.3 0 0 0 1.1-1.9L9.5 5.5v-4",
  terminal: "M2 3h12v10H2zM4.5 6.5 6.5 8l-2 1.5M8 10h3",
  bolt: "M9 1.5 3 9h4.5L7 14.5 13 7H8.5z",
  rocket: "M9.5 2.5c2-1 4-1 4-1s0 2-1 4L8 10 6 8zM6 8l-2.5.5L2 10l3 1M8 10l-.5 2.5L6 14l-1-3M10.5 5.5h.01",
  alert: "M8 6v3M8 11.5h.01M6.9 2.2 1.2 12.1A1.3 1.3 0 0 0 2.3 14h11.4a1.3 1.3 0 0 0 1.1-1.9L9.1 2.2a1.3 1.3 0 0 0-2.2 0Z",
};

export function Icon({ name, className = "h-4 w-4" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}
