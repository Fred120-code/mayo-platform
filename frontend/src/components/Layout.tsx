import { NavLink, Outlet } from "react-router-dom";

const link = ({ isActive }: { isActive: boolean }) =>
  `-mb-px border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
    isActive ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
  }`;

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-mist bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 px-6">
          <NavLink to="/" className="flex items-baseline gap-3 py-4">
            <span className="font-mono text-base font-medium tracking-tight">MAYO1</span>
            <span className="text-sm text-muted">Plateforme pédagogique de signature post-quantique</span>
          </NavLink>
          <nav className="flex gap-6">
            <NavLink to="/" end className={link}>Accueil</NavLink>
            <NavLink to="/lab" className={link}>Laboratoire</NavLink>
            <NavLink to="/admin" className={link}>Administration</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <Outlet />
      </main>
      <footer className="border-t border-mist bg-paper">
        <div className="mx-auto max-w-6xl px-6 py-5 text-xs text-muted">
          Projet éducatif. Implémentation de MAYO1 non validée par les vecteurs de test officiels : ne protège aucune donnée réelle.
        </div>
      </footer>
    </div>
  );
}
