import { useMemo, useState } from "react";
import { EMPTY_FILTERS, SUBMIT_URL, catalog, filterTools, sortTools } from "../lib/catalog";
import type { Filters } from "../types";
import FilterBar, { FacetRail, type ViewMode } from "./FilterBar";
import Icon from "./Icon";
import ToolCard from "./ToolCard";

const STEPS = [
  { n: "01", title: "Sugira", text: "Abra uma issue pelo formulário com o link da ferramenta." },
  { n: "02", title: "O sommelier avalia", text: "Um bot analisa o repositório, saúde, tags de acesso/formato e categorias." },
  { n: "03", title: "Comunidade vota", text: "Reações na issue viram nota e os comentários viram a discussão da página." },
];

const EmptyCatalogState = () => (
  <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center">
    <p className="font-mono text-sm text-muted">o catálogo ainda está vazio</p>
    <h2 className="max-w-lg text-2xl font-semibold text-fg">Seja quem coloca a primeira ferramenta no mapa.</h2>
    <a
      href={SUBMIT_URL}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-110"
    >
      <Icon name="plus" className="size-4" />
      Sugerir ferramenta
    </a>
  </div>
);

const EmptyFilterState = ({ onClear }: { onClear: () => void }) => (
  <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line bg-panel/40 px-6 py-14 text-center">
    <Icon name="search" className="size-6 text-muted" />
    <div className="space-y-1">
      <h2 className="text-lg font-semibold text-fg">Nenhuma ferramenta encontrada</h2>
      <p className="max-w-md text-sm text-muted">
        Tente remover alguns filtros ou buscar por outro termo, tecnologia ou categoria.
      </p>
    </div>
    <button
      type="button"
      onClick={onClear}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-panel-2 px-4 py-2 text-sm font-medium text-fg hover:border-accent"
    >
      <Icon name="close" className="size-4" />
      Limpar filtros
    </button>
  </div>
);

const CatalogView = () => {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  const results = useMemo(() => sortTools(filterTools(catalog.tools, filters), filters.sort), [filters]);
  const { stats } = catalog;

  return (
    <div className="flex flex-col gap-6">
      {/* Hero editorial compacto */}
      <section className="flex flex-col gap-4 border-b border-line/70 pt-6 pb-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-fg sm:text-4xl">
              Enciclopédia tech curada pela <span className="text-accent">comunidade</span>.
            </h1>
            <p className="max-w-2xl text-sm text-muted sm:text-base">
              Ferramentas, MCPs, agentes de IA e projetos self-hosted avaliados pelo{" "}
              <span className="font-mono text-fg">tool-sommelier</span> com voto e discussão via GitHub.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-line bg-panel/70 px-4 py-2.5 font-mono text-xs">
              <div className="flex items-baseline gap-1.5">
                <dd className="text-sm font-semibold text-fg">{stats.tools}</dd>
                <dt className="text-muted">ferramentas</dt>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dd className="text-sm font-semibold text-fg">{stats.categories}</dd>
                <dt className="text-muted">categorias</dt>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dd className="text-sm font-semibold text-fg">{stats.pending}</dd>
                <dt className="text-muted">pendentes</dt>
              </div>
            </dl>

            <button
              type="button"
              aria-expanded={howItWorksOpen}
              onClick={() => setHowItWorksOpen((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-panel/70 px-3 py-2 text-xs font-medium text-muted hover:border-accent/60 hover:text-fg"
            >
              <span>Como funciona?</span>
              <Icon
                name="chevronDown"
                className={`size-3.5 motion-safe:transition ${howItWorksOpen ? "rotate-180 text-accent" : ""}`}
              />
            </button>
          </div>
        </div>

        {howItWorksOpen && (
          <ol className="grid gap-3 pt-1 sm:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-xl border border-line bg-panel/60 p-4">
                <span className="font-mono text-xs font-semibold text-accent">{s.n}</span>
                <p className="mt-1 font-medium text-fg">{s.title}</p>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {catalog.tools.length === 0 ? (
        <EmptyCatalogState />
      ) : (
        <div className="flex flex-col gap-5">
          <FilterBar
            tools={catalog.tools}
            filteredCount={results.length}
            filters={filters}
            viewMode={viewMode}
            onChange={setFilters}
            onViewModeChange={setViewMode}
          />

          <div className="flex items-start gap-6">
            <FacetRail tools={catalog.tools} filters={filters} onChange={setFilters} />

            <section aria-label="Resultados" className="min-w-0 flex-1">
              {results.length === 0 ? (
                <EmptyFilterState onClear={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })} />
              ) : viewMode === "list" ? (
                <div className="flex flex-col gap-3">
                  {results.map((tool) => (
                    <ToolCard key={tool.number} tool={tool} viewMode="list" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {results.map((tool) => (
                    <ToolCard key={tool.number} tool={tool} viewMode="grid" />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default CatalogView;
