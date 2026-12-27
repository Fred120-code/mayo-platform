import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useParams } from "react-router-dom";
import { GROUPS, PAGES, href } from "../docs/registry";

type TocItem = { id: string; text: string; level: 2 | 3 };

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const groups = GROUPS.map((g) => ({
    ...g,
    pages: g.pages.filter((p) => !q || `${p.title} ${p.lead}`.toLowerCase().includes(q)),
  })).filter((g) => g.pages.length > 0);

  return (
    <div className="space-y-6">
      <label className="relative block">
        <span className="sr-only">Filtrer la documentation</span>
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone"
          fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtrer…"
          className="w-full rounded-md border border-mist bg-white py-1.5 pl-8 pr-3 text-sm placeholder:text-stone focus:border-accent focus:outline-none" />
      </label>
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-2.5 text-xs font-semibold text-ink">{g.title}</p>
          <ul className="space-y-px">
            {g.pages.map((p) => (
              <li key={p.slug}>
                <NavLink to={href(p.slug)} end onClick={onNavigate}
                  className={({ isActive }) => `block rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors ${
                    isActive ? "bg-accent/[0.07] font-medium text-accent" : "text-muted hover:bg-paper hover:text-ink"}`}>
                  {p.title}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {groups.length === 0 && <p className="px-2.5 text-sm text-muted">Aucune page ne correspond.</p>}
    </div>
  );
}

function useToc(slug: string, root: React.RefObject<HTMLElement>) {
  const [items, setItems] = useState<TocItem[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const heads = Array.from(el.querySelectorAll<HTMLHeadingElement>("h2[id], h3[id]"));
    setItems(heads.map((h) => ({ id: h.id, text: h.textContent?.replace(/#$/, "").trim() ?? "", level: h.tagName === "H2" ? 2 : 3 })));
    // Section active : le dernier titre passé sous le haut de l'écran, ou le dernier titre en bas de page.
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        let current = heads[0];
        for (const h of heads) if (h.getBoundingClientRect().top < 140) current = h;
        if (atBottom && heads.length) current = heads[heads.length - 1];
        setActive(current?.id ?? "");
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [slug, root]);

  return { items, active };
}

export default function Docs() {
  const { slug = "" } = useParams();
  const { hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const article = useRef<HTMLElement>(null);

  const index = PAGES.findIndex((p) => p.slug === slug);
  const page = PAGES[index] ?? PAGES[0];
  const prev = index > 0 ? PAGES[index - 1] : null;
  const next = index >= 0 && index < PAGES.length - 1 ? PAGES[index + 1] : null;
  const { items, active } = useToc(page.slug, article);
  const Content = useMemo(() => page.component, [page]);

  useEffect(() => {
    document.title = `${page.title} · Docs MAYO1`;
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
    return () => { document.title = "MAYO Platform"; };
  }, [page, hash]);

  return (
    <div className="mx-auto flex w-full max-w-[1400px] gap-10 px-4 sm:px-6">
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto py-8 pr-2 [scrollbar-width:thin] [scrollbar-color:#dde2e8_transparent]">
          <Sidebar />
        </div>
      </aside>

      <div className="min-w-0 flex-1 py-6 lg:py-10">
        <div className="mb-6 lg:hidden">
          <button onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}
            className="flex w-full items-center justify-between rounded-md border border-mist px-3 py-2 text-sm">
            <span><span className="text-muted">{page.group} /</span> <span className="font-medium">{page.title}</span></span>
            <span className="text-stone" aria-hidden>{menuOpen ? "▴" : "▾"}</span>
          </button>
          {menuOpen && <div className="mt-2 rounded-md border border-mist p-3"><Sidebar onNavigate={() => setMenuOpen(false)} /></div>}
        </div>

        <div className="flex gap-10">
          <div className="min-w-0 max-w-3xl flex-1">
            <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-[13px] text-muted">
              <Link to="/docs" className="hover:text-ink">Docs</Link>
              <span className="text-stone">/</span>
              <span>{page.group}</span>
            </nav>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{page.title}</h1>
            <p className="mt-3 text-lg leading-8 text-muted">{page.lead}</p>

            <article ref={article} key={page.slug} className="docs-prose mt-8 border-t border-mist pt-8">
              <Content />
            </article>

            <nav aria-label="Pages voisines" className="mt-16 grid gap-3 border-t border-mist pt-6 sm:grid-cols-2">
              {prev ? (
                <Link to={href(prev.slug)} className="group rounded-md border border-mist p-4 hover:border-stone">
                  <p className="text-xs text-muted">← Précédent</p>
                  <p className="mt-1 font-medium text-ink group-hover:text-accent">{prev.title}</p>
                </Link>
              ) : <span />}
              {next && (
                <Link to={href(next.slug)} className="group rounded-md border border-mist p-4 text-right hover:border-stone">
                  <p className="text-xs text-muted">Suivant →</p>
                  <p className="mt-1 font-medium text-ink group-hover:text-accent">{next.title}</p>
                </Link>
              )}
            </nav>
          </div>

          {items.length > 0 && (
            <aside className="hidden w-52 shrink-0 xl:block">
              <div className="sticky top-10">
                <p className="mb-3 text-xs font-semibold text-ink">Sur cette page</p>
                <ul className="space-y-2 border-l border-mist text-[13px]">
                  {items.map((it) => (
                    <li key={it.id}>
                      <a href={`#${it.id}`}
                        className={`-ml-px block border-l py-0.5 transition-colors ${it.level === 3 ? "pl-6" : "pl-3"} ${
                          active === it.id ? "border-accent font-medium text-accent" : "border-transparent text-muted hover:text-ink"}`}>
                        {it.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
