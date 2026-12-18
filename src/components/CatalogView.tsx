import { useMemo, useState } from "react";
import { EMPTY_FILTERS, SUBMIT_URL, catalog, filterTools, sortTools } from "../lib/catalog";
import type { Filters } from "../types";
import FilterBar from "./FilterBar";
import ToolCard from "./ToolCard";

const STEPS = [
  { n: "1", title: "Sugira", text: "Abra uma issue pelo formulário com o link da ferramenta." },
  { n: "2", title: "O sommelier avalia", text: "Um bot comenta o que é, a saúde do repositório e as categorias detectadas." },
  { n: "3", title: "Comunidade vota", text: "Reações positivas e negativas na issue viram nota; os comentários viram a discussão da página." },
];

const EmptyState = () => (
  <div className="flex flex-col items-center gap-6 rounded-2xl border border-dashed border-line px-6 py-16 text-center">
    <p className="font-mono text-sm text-muted">o catálogo ainda está vazio</p>
    <h2 className="max-w-lg text-2xl font-semibold text-fg">Seja quem coloca a primeira ferramenta no mapa.</h2>
    <a href={SUBMIT_URL} target="_blank" rel="noreferrer" className="rounded-md bg-accent px-4 py-2 font-medium text-ink hover:brightness-110">
      + Sugerir ferramenta
    </a>
  </div>
);

const CatalogView = () => {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const results = useMemo(() => sortTools(filterTools(catalog.tools, filters), filters.sort), [filters]);
  const { stats } = catalog;

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-6 pt-6">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-fg sm:text-5xl">
          A enciclopédia de ferramentas que a <span className="text-accent">comunidade</span> mantém.
        </h1>
        <p className="max-w-2xl text-muted">
          Cada ferramenta é uma issue no GitHub: entra pelo formulário, é avaliada pelo tool-sommelier, categorizada automaticamente e
          ganha uma página com discussão própria.
        </p>
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-xl border border-line bg-panel/40 p-4">
              <span className="font-mono text-xs text-accent">0{s.n}</span>
              <p className="mt-1 font-medium text-fg">{s.title}</p>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm">
          <div className="flex gap-2"><dt className="text-muted">ferramentas</dt><dd className="text-fg">{stats.tools}</dd></div>
          <div className="flex gap-2"><dt className="text-muted">categorias</dt><dd className="text-fg">{stats.categories}</dd></div>
          <div className="flex gap-2"><dt className="text-muted">em moderação</dt><dd className="text-fg">{stats.pending}</dd></div>
        </dl>
      </section>

      {catalog.tools.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <FilterBar tools={catalog.tools} filters={filters} onChange={setFilters} />
          <section aria-live="polite" aria-label="Resultados">
            <p className="mb-3 font-mono text-xs text-muted">{results.length} resultado(s)</p>
            {results.length === 0 ? (
              <p className="text-muted">Nada encontrado com esses filtros.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((tool) => (
                  <ToolCard key={tool.number} tool={tool} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default CatalogView;
