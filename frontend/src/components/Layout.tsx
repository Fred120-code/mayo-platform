import { NavLink, Outlet, useLocation } from "react-router-dom";

const link = ({ isActive }: { isActive: boolean }) =>
  `-mb-px border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
    isActive ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
  }`;

export default function Layout() {
  const docs = useLocation().pathname.startsWith("/docs");
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-mist bg-white">
        <div className={`mx-auto flex flex-wrap items-center justify-between gap-x-8 px-6 ${docs ? "max-w-[1400px]" : "max-w-6xl"}`}>
          <NavLink to="/" className="py-4 font-mono text-base font-medium tracking-tight">
            MAYO1
          </NavLink>
          <nav className="flex gap-6">
            <NavLink to="/" end className={link}>Accueil</NavLink>
            <NavLink to="/lab" className={link}>Laboratoire</NavLink>
            <NavLink to="/oscar" className={link}>Oscar</NavLink>
            <NavLink to="/docs" className={link}>Docs</NavLink>
          </nav>
        </div>
      </header>
      <main className={docs ? "w-full flex-1" : "mx-auto w-full max-w-6xl flex-1 px-6 py-10"}>
        <Outlet />
      </main>
    </div>
  );
}
