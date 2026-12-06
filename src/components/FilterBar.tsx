import { facetCounts, taxonomy } from "../lib/catalog";
import type { Filters, Tool } from "../types";
import { Chip } from "./ui";

interface FilterBarProps {
  tools: Tool[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}

type ListKey = "categories" | "ecosystems" | "tags";

const FilterBar = ({ tools, filters, onChange }: FilterBarProps) => {
  const toggle = (key: ListKey, id: string) => {
    const current = filters[key];
    onChange({ ...filters, [key]: current.includes(id) ? current.filter((x) => x !== id) : [...current, id] });
  };

  const groups: { key: ListKey; title: string; items: { id: string; label: string; color?: string; count: number }[] }[] = [
    { key: "categories", title: "Categorias", items: facetCounts(taxonomy.categories, tools, (t) => t.categories) },
    { key: "ecosystems", title: "Ecossistemas", items: facetCounts(taxonomy.ecosystems, tools, (t) => t.ecosystems) },
    {
      key: "tags",
      title: "Tags",
      items: taxonomy.tags
        .map((tag) => ({ id: tag, label: tag, count: tools.filter((t) => t.tags.includes(tag)).length }))
        .filter((t) => t.count > 0),
    },
  ];

  const active = filters.query || groups.some((g) => filters[g.key].length > 0);

  return (
    <section aria-label="Filtros" className="flex flex-col gap-4">
      <div className="flex gap-2">
        <label htmlFor="busca" className="sr-only">
          Buscar ferramenta
        </label>
        <input
          id="busca"
          type="search"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
          placeholder="Buscar por nome, descrição ou tópico…"
          className="w-full rounded-lg border border-line bg-panel px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {active && (
          <button
            type="button"
            onClick={() => onChange({ query: "", categories: [], ecosystems: [], tags: [] })}
            className="shrink-0 rounded-lg border border-line px-3 text-sm text-muted hover:text-fg"
          >
            Limpar
          </button>
        )}
      </div>
      {groups
        .filter((g) => g.items.length > 0)
        .map((group) => (
          <div key={group.key} className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 w-28 shrink-0 font-mono text-xs uppercase tracking-wider text-muted">{group.title}</span>
            {group.items.map((item) => (
              <Chip key={item.id} color={item.color} pressed={filters[group.key].includes(item.id)} onClick={() => toggle(group.key, item.id)}>
                {item.label} <span className="opacity-60">{item.count}</span>
              </Chip>
            ))}
          </div>
        ))}
    </section>
  );
};

export default FilterBar;
