import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import logo from "@/assets/marina-logo-oliva.png.asset.json";

const nav = [
  { to: "/", label: "Home" },
  { to: "/sobre", label: "Sobre a Marina" },
  { to: "/prestacao-de-contas", label: "Prestação de contas" },
  { to: "/blog", label: "Blog" },
] as const;

export function Header() {
  const { location } = useRouterState();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur">
      <div className="container-page grid h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Marina Helou — página inicial">
          <img src={logo.url} alt="Marina Helou" className="h-12 w-auto shrink-0 md:h-14" />
        </Link>

        <div className="flex items-center gap-8">
          <nav className="hidden items-center gap-8 md:flex">
            {nav.map((n) => {
              const active = n.to === "/" ? location.pathname === "/" : location.pathname.startsWith(n.to);
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`relative py-1 text-sm font-medium transition-colors ${
                    active ? "text-[color:var(--olive)]" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {n.label}
                  {active && (
                    <span aria-hidden className="absolute -bottom-0.5 left-0 h-0.5 w-full rounded-full bg-primary" />
                  )}
                </Link>
              );
            })}
          </nav>

          <button
            aria-label="Abrir menu"
            className="rounded-lg border border-border p-2 md:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border md:hidden">
          <div className="container-page flex flex-col gap-1 py-4">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 text-sm font-medium hover:bg-[color:var(--cream-deep)]"
              >
                {n.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
