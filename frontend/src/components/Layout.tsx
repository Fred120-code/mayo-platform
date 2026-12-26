import { NavLink, Outlet } from "react-router-dom";

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-xl px-4 py-2 text-sm font-medium transition ${isActive ? "bg-ink text-paper" : "text-muted hover:text-ink"}`;

export default function Layout() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <NavLink to="/" className="text-xl font-semibold tracking-tight">
          MAYO<span className="text-accent">.</span>platform
        </NavLink>
        <nav className="flex gap-1">
          <NavLink to="/" end className={link}>Accueil</NavLink>
          <NavLink to="/lab" className={link}>Laboratoire</NavLink>
          <NavLink to="/admin" className={link}>Admin</NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-6xl px-6 pb-10 text-xs text-muted">
        Projet éducatif : implémentation MAYO1 non validée par les vecteurs officiels. Ne protège aucune donnée réelle.
      </footer>
    </div>
  );
}
