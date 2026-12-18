import { useEffect, useRef, useState } from "react";
import {
  EMPTY_FILTERS,
  QUICK_PRESETS,
  countActiveFilters,
  facetCounts,
  findEntry,
  isPresetActive,
  taxonomy,
  togglePreset,
} from "../lib/catalog";
import { VERDICT_META } from "../lib/verdict";
import type { Filters, RadarRing, SortOption, Tool, VerdictLevel } from "../types";
import Icon from "./Icon";
import { Chip, Dot } from "./ui";

export type ViewMode = "grid" | "list";

interface FilterBarProps {
  tools: Tool[];
  filteredCount: number;
  filters: Filters;
  viewMode: ViewMode;
  onChange: (filters: Filters) => void;
  onViewModeChange: (mode: ViewMode) => void;
}

type ArrayKey = "categories" | "ecosystems" | "tags" | "verdicts" | "radarRings";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "votes", label: "Mais votadas" },
  { value: "health", label: "Maior saúde" },
  { value: "stars", label: "Mais estrelas" },
  { value: "recent", label: "Mais recentes" },
];

const VERDICT_ORDER: VerdictLevel[] = ["green", "yellow", "red"];

const toggleArrayValue = (filters: Filters, key: ArrayKey, id: string): Filters => {
  const current = filters[key] as string[];
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  return { ...filters, [key]: next };
};

interface FacetItem {
  id: string;
  label: string;
  color?: string;
  count: number;
}

const buildFacetGroups = (tools: Tool[]) => {
  const accessTags = taxonomy.tagGroups?.access ?? [];
  const formatTags = taxonomy.tagGroups?.format ?? [];
  const tagCount = (tag: string) => tools.filter((t) => t.tags.includes(tag)).length;

  const verdicts: FacetItem[] = VERDICT_ORDER.map((v) => ({
    id: v,
    label: VERDICT_META[v].label,
    color: VERDICT_META[v].color,
    count: tools.filter((t) => t.sommelier?.verdict === v).length,
  })).filter((i) => i.count > 0);

  const radarRings: FacetItem[] = taxonomy.radar
    .map((r) => ({
      id: r.id,
      label: r.label,
      color: r.color,
      count: tools.filter((t) => t.radar.ring === r.id).length,
    }))
    .filter((i) => i.count > 0);

  const access: FacetItem[] = accessTags
    .map((tag) => ({ id: tag, label: tag, count: tagCount(tag) }))
    .filter((i) => i.count > 0);

  const format: FacetItem[] = formatTags
    .map((tag) => ({ id: tag, label: tag, count: tagCount(tag) }))
    .filter((i) => i.count > 0);

  const categories: FacetItem[] = facetCounts(taxonomy.categories, tools, (t) => t.categories);
  const ecosystems: FacetItem[] = facetCounts(taxonomy.ecosystems, tools, (t) => t.ecosystems);

  return { verdicts, radarRings, access, format, categories, ecosystems };
};

interface FacetSectionProps {
  title: string;
  items: FacetItem[];
  selected: string[];
  onToggle: (id: string) => void;
  collapsibleLimit?: number;
}

const FacetSection = ({ title, items, selected, onToggle, collapsibleLimit }: FacetSectionProps) => {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return null;

  const canCollapse = collapsibleLimit != null && items.length > collapsibleLimit;
  const visible = canCollapse && !expanded ? items.slice(0, collapsibleLimit) : items;

  return (
    <div className="flex flex-col gap-2 border-b border-line/60 pb-4 last:border-b-0 last:pb-0">
      <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <ul className="flex flex-col gap-1">
        {visible.map((item) => {
          const active = selected.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onToggle(item.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs motion-safe:transition ${
                  active
                    ? "bg-accent/15 font-medium text-fg ring-1 ring-accent/50"
                    : "text-muted hover:bg-panel-2/70 hover:text-fg"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {item.color && <Dot color={item.color} />}
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] opacity-70">{item.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {canCollapse && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 self-start px-2.5 py-1 font-mono text-[11px] text-accent hover:underline"
        >
          <span>{expanded ? "Mostrar menos" : `Ver todas (${items.length})`}</span>
          <Icon name="chevronDown" className={`size-3 motion-safe:transition ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
};

export const FacetRail = ({
  tools,
  filters,
  onChange,
}: {
  tools: Tool[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}) => {
  const groups = buildFacetGroups(tools);

  return (
    <aside
      aria-label="Filtros laterais"
      className="hidden w-[260px] shrink-0 flex-col gap-4 self-start rounded-xl border border-line bg-panel/70 p-4 lg:flex"
    >
      <FacetSection
        title="Veredito Sommelier"
        items={groups.verdicts}
        selected={filters.verdicts}
        onToggle={(id) => onChange(toggleArrayValue(filters, "verdicts", id))}
      />
      <FacetSection
        title="Anel do Radar"
        items={groups.radarRings}
        selected={filters.radarRings}
        onToggle={(id) => onChange(toggleArrayValue(filters, "radarRings", id))}
      />
      <FacetSection
        title="Acesso & Hospedagem"
        items={groups.access}
        selected={filters.tags}
        onToggle={(id) => onChange(toggleArrayValue(filters, "tags", id))}
      />
      <FacetSection
        title="Formato / Tipo"
        items={groups.format}
        selected={filters.tags}
        onToggle={(id) => onChange(toggleArrayValue(filters, "tags", id))}
      />
      <FacetSection
        title="Categorias"
        items={groups.categories}
        selected={filters.categories}
        onToggle={(id) => onChange(toggleArrayValue(filters, "categories", id))}
        collapsibleLimit={6}
      />
      <FacetSection
        title="Ecossistemas"
        items={groups.ecosystems}
        selected={filters.ecosystems}
        onToggle={(id) => onChange(toggleArrayValue(filters, "ecosystems", id))}
      />
    </aside>
  );
};

const FilterBar = ({ tools, filteredCount, filters, viewMode, onChange, onViewModeChange }: FilterBarProps) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const activeCount = countActiveFilters(filters);
  const groups = buildFacetGroups(tools);

  // Atalho ⌘K / Ctrl+K e "/" para focar a busca
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = document.activeElement as HTMLElement | null;
        const tag = el?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable) return;
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Gerenciamento de foco, Escape e scroll lock do Drawer Mobile
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    triggerRef.current?.focus();
  };

  const activeChips: { key: string; label: string; color?: string; onRemove: () => void }[] = [];
  if (filters.query.trim()) {
    activeChips.push({
      key: "query",
      label: `Busca: "${filters.query.trim()}"`,
      onRemove: () => onChange({ ...filters, query: "" }),
    });
  }
  for (const v of filters.verdicts) {
    activeChips.push({
      key: `verdict-${v}`,
      label: VERDICT_META[v].label,
      color: VERDICT_META[v].color,
      onRemove: () => onChange(toggleArrayValue(filters, "verdicts", v)),
    });
  }
  for (const r of filters.radarRings) {
    const entry = findEntry(taxonomy.radar, r as RadarRing);
    activeChips.push({
      key: `radar-${r}`,
      label: `Radar: ${entry?.label ?? r}`,
      color: entry?.color,
      onRemove: () => onChange(toggleArrayValue(filters, "radarRings", r)),
    });
  }
  for (const tag of filters.tags) {
    activeChips.push({
      key: `tag-${tag}`,
      label: tag,
      onRemove: () => onChange(toggleArrayValue(filters, "tags", tag)),
    });
  }
  for (const catId of filters.categories) {
    const entry = findEntry(taxonomy.categories, catId);
    activeChips.push({
      key: `cat-${catId}`,
      label: entry?.label ?? catId,
      color: entry?.color,
      onRemove: () => onChange(toggleArrayValue(filters, "categories", catId)),
    });
  }
  for (const ecoId of filters.ecosystems) {
    const entry = findEntry(taxonomy.ecosystems, ecoId);
    activeChips.push({
      key: `eco-${ecoId}`,
      label: entry?.label ?? ecoId,
      color: entry?.color,
      onRemove: () => onChange(toggleArrayValue(filters, "ecosystems", ecoId)),
    });
  }

  return (
    <section aria-label="Busca e filtros" className="flex flex-col gap-3">
      {/* Linha principal: busca + ordenação + grade/lista + botão mobile */}
      <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="busca" className="sr-only">
            Buscar ferramenta
          </label>
          <Icon
            name="search"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
          />
          <input
            ref={searchInputRef}
            id="busca"
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Buscar ferramentas, MCPs, stacks ou tags…"
            className="h-11 w-full rounded-xl border border-line bg-panel pl-10 pr-16 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[11px] text-muted sm:inline-block">
            ⌘K
          </kbd>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label htmlFor="ordenar" className="sr-only">
            Ordenar por
          </label>
          <select
            id="ordenar"
            value={filters.sort}
            onChange={(e) => onChange({ ...filters, sort: e.target.value as SortOption })}
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-panel px-3 text-sm text-fg focus:border-accent focus:outline-none sm:flex-initial"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="inline-flex h-11 shrink-0 items-center rounded-xl border border-line bg-panel p-1" role="group" aria-label="Modo de visualização">
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              aria-label="Visualização em grade"
              onClick={() => onViewModeChange("grid")}
              className={`inline-flex size-9 items-center justify-center rounded-lg motion-safe:transition ${
                viewMode === "grid" ? "bg-panel-2 text-accent" : "text-muted hover:text-fg"
              }`}
            >
              <Icon name="grid" className="size-4" />
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "list"}
              aria-label="Visualização em lista"
              onClick={() => onViewModeChange("list")}
              className={`inline-flex size-9 items-center justify-center rounded-lg motion-safe:transition ${
                viewMode === "list" ? "bg-panel-2 text-accent" : "text-muted hover:text-fg"
              }`}
            >
              <Icon name="list" className="size-4" />
            </button>
          </div>

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-panel px-3 text-sm font-medium text-fg hover:border-accent/60 lg:hidden"
          >
            <Icon name="sliders" className="size-4 text-accent" />
            <span>Filtros</span>
            {activeCount > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent font-mono text-[11px] font-semibold text-ink">
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Quick-Filters de 1 clique + link para o Grafo */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted">
            <Icon name="sparkles" className="size-3.5 text-glow" />
            Rápidos
          </span>
          {QUICK_PRESETS.map((preset) => {
            const pressed = isPresetActive(filters, preset);
            return (
              <Chip key={preset.id} pressed={pressed} onClick={() => onChange(togglePreset(filters, preset))}>
                {preset.label}
              </Chip>
            );
          })}
        </div>

        <a
          href="#/grafo"
          className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
        >
          <span>Explorar no Grafo</span>
          <Icon name="arrowRight" className="size-3.5" />
        </a>
      </div>

      {/* Faixa horizontal rolável de categorias no mobile */}
      {groups.categories.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden" aria-label="Categorias rápidas">
          {groups.categories.map((cat) => (
            <Chip
              key={cat.id}
              color={cat.color}
              pressed={filters.categories.includes(cat.id)}
              onClick={() => onChange(toggleArrayValue(filters, "categories", cat.id))}
            >
              <span className="whitespace-nowrap">{cat.label}</span>
              <span className="opacity-60">{cat.count}</span>
            </Chip>
          ))}
        </div>
      )}

      {/* Contador de resultados + chips removíveis de filtros ativos */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="font-mono text-xs text-muted" aria-live="polite">
          <span className="font-semibold text-fg">{filteredCount}</span> ferramenta(s) encontrada(s)
        </p>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <Chip
                key={chip.key}
                color={chip.color}
                onRemove={chip.onRemove}
                removeLabel={`Remover filtro ${chip.label}`}
              >
                {chip.label}
              </Chip>
            ))}
            <button
              type="button"
              onClick={() => onChange({ ...EMPTY_FILTERS, sort: filters.sort })}
              className="px-2 py-1 font-mono text-xs text-muted hover:text-fg"
            >
              Limpar tudo
            </button>
          </div>
        )}
      </div>

      {/* Bottom Sheet Drawer Mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/75"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filtros do catálogo"
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-2xl border-t border-line bg-panel shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <Icon name="sliders" className="size-4 text-accent" />
                <h2 className="font-mono text-sm font-semibold text-fg">Filtros</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Fechar filtros"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-panel-2 hover:text-fg"
              >
                <Icon name="close" className="size-5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
              <FacetSection
                title="Veredito Sommelier"
                items={groups.verdicts}
                selected={filters.verdicts}
                onToggle={(id) => onChange(toggleArrayValue(filters, "verdicts", id))}
              />
              <FacetSection
                title="Anel do Radar"
                items={groups.radarRings}
                selected={filters.radarRings}
                onToggle={(id) => onChange(toggleArrayValue(filters, "radarRings", id))}
              />
              <FacetSection
                title="Acesso & Hospedagem"
                items={groups.access}
                selected={filters.tags}
                onToggle={(id) => onChange(toggleArrayValue(filters, "tags", id))}
              />
              <FacetSection
                title="Formato / Tipo"
                items={groups.format}
                selected={filters.tags}
                onToggle={(id) => onChange(toggleArrayValue(filters, "tags", id))}
              />
              <FacetSection
                title="Categorias"
                items={groups.categories}
                selected={filters.categories}
                onToggle={(id) => onChange(toggleArrayValue(filters, "categories", id))}
              />
              <FacetSection
                title="Ecossistemas"
                items={groups.ecosystems}
                selected={filters.ecosystems}
                onToggle={(id) => onChange(toggleArrayValue(filters, "ecosystems", id))}
              />
            </div>

            <div className="flex items-center gap-3 border-t border-line bg-ink px-4 py-3">
              <button
                type="button"
                onClick={() => onChange({ ...EMPTY_FILTERS, sort: filters.sort })}
                className="min-h-[44px] rounded-xl border border-line px-4 text-sm font-medium text-muted hover:text-fg"
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                className="min-h-[44px] flex-1 rounded-xl bg-accent px-4 text-sm font-semibold text-ink hover:brightness-110"
              >
                Ver {filteredCount} ferramenta{filteredCount === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default FilterBar;
