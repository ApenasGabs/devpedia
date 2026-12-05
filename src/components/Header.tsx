import { REPO_URL, SUBMIT_URL } from "../lib/catalog";
import type { Route } from "../lib/useHashRoute";

const LINKS = [
  { href: "#/", view: "catalogo", label: "Catálogo" },
  { href: "#/grafo", view: "grafo", label: "Grafo" },
  { href: "#/radar", view: "radar", label: "Radar" },
] as const;

const Header = ({ route }: { route: Route }) => (
  <header className="sticky top-0 z-20 border-b border-line bg-ink/85 backdrop-blur">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
      <a href="#/" className="flex items-baseline gap-2 font-mono text-lg font-semibold text-fg">
        <span aria-hidden className="text-accent">
          ◆
        </span>
        devpedia
      </a>
      <nav aria-label="Seções" className="flex gap-1">
        {LINKS.map((link) => {
          const active = route.view === link.view;
          return (
            <a
              key={link.view}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm transition ${active ? "bg-panel text-fg" : "text-muted hover:text-fg"}`}
            >
              {link.label}
            </a>
          );
        })}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-sm text-muted hover:text-fg">
          GitHub
        </a>
        <a
          href={SUBMIT_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-ink hover:brightness-110"
        >
          + Sugerir ferramenta
        </a>
      </div>
    </div>
  </header>
);

export default Header;
