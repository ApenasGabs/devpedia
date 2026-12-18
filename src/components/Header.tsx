import { REPO_URL, SUBMIT_URL } from "../lib/catalog";
import type { Route } from "../lib/useHashRoute";
import Icon, { type IconName } from "./Icon";

const LINKS: { href: string; view: "catalogo" | "grafo" | "radar"; label: string; icon: IconName }[] = [
  { href: "#/", view: "catalogo", label: "Catálogo", icon: "book" },
  { href: "#/grafo", view: "grafo", label: "Grafo", icon: "network" },
  { href: "#/radar", view: "radar", label: "Radar", icon: "radar" },
];

const Header = ({ route }: { route: Route }) => (
  <>
    <header className="sticky top-0 z-30 h-16 border-b border-line bg-ink/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <a href="#/" className="flex items-baseline gap-2 font-mono text-lg font-semibold text-fg">
            <span aria-hidden className="text-accent">
              ◆
            </span>
            devpedia
          </a>
          <nav aria-label="Seções" className="hidden items-center gap-1 md:flex">
            {LINKS.map((link) => {
              const active = route.view === link.view;
              return (
                <a
                  key={link.view}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium motion-safe:transition ${
                    active ? "bg-panel-2 text-fg" : "text-muted hover:bg-panel/60 hover:text-fg"
                  }`}
                >
                  <Icon name={link.icon} className="size-4" />
                  {link.label}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-muted hover:text-fg md:inline-flex"
          >
            <Icon name="github" className="size-4" />
            GitHub
          </a>
          <a
            href={SUBMIT_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-ink hover:brightness-110"
          >
            <Icon name="plus" className="size-4" />
            <span className="sm:hidden">Sugerir</span>
            <span className="hidden sm:inline">Sugerir ferramenta</span>
          </a>
        </div>
      </div>
    </header>

    <nav
      aria-label="Navegação móvel"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink md:hidden"
    >
      <div className="grid grid-cols-4">
        {LINKS.map((link) => {
          const active = route.view === link.view;
          return (
            <a
              key={link.view}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium motion-safe:transition ${
                active ? "text-accent" : "text-muted hover:text-fg"
              }`}
            >
              <Icon name={link.icon} className="size-4" />
              <span>{link.label}</span>
            </a>
          );
        })}
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[52px] flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-medium text-muted hover:text-fg"
        >
          <Icon name="github" className="size-4" />
          <span>GitHub</span>
        </a>
      </div>
    </nav>
  </>
);

export default Header;
