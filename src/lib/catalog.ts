import rawCatalog from "../data/catalog.json";
import rawTaxonomy from "../../taxonomy/taxonomy.json";
import type { Catalog, Filters, SortOption, Taxonomy, TaxonomyEntry, Tool } from "../types";

export const catalog = rawCatalog as unknown as Catalog;
export const taxonomy = rawTaxonomy as unknown as Taxonomy;

const REPO = catalog.repo || "ApenasGabs/devpedia";
export const SUBMIT_URL = `https://github.com/${REPO}/issues/new?template=sugerir-ferramenta.yml`;
export const REPO_URL = `https://github.com/${REPO}`;

export const EMPTY_FILTERS: Filters = {
  query: "",
  categories: [],
  ecosystems: [],
  tags: [],
  verdicts: [],
  radarRings: [],
  sort: "votes",
};

export interface QuickPreset {
  id: string;
  label: string;
  patch: Partial<Filters>;
}

export const QUICK_PRESETS: QuickPreset[] = [
  { id: "open-source", label: "Open Source", patch: { tags: ["open-source"] } },
  { id: "self-hosted", label: "Self-Hosted", patch: { tags: ["self-hosted"] } },
  { id: "ia-mcp", label: "IA & MCP", patch: { categories: ["ai", "mcp"] } },
  { id: "roda-local", label: "Roda Local", patch: { tags: ["roda-local"] } },
  { id: "docker", label: "Docker", patch: { tags: ["docker"] } },
  { id: "vale-testar", label: "Vale testar", patch: { radarRings: ["adotar", "testar"] } },
];

type ArrayFilterKey = "categories" | "ecosystems" | "tags" | "verdicts" | "radarRings";
const ARRAY_FILTER_KEYS: ArrayFilterKey[] = ["categories", "ecosystems", "tags", "verdicts", "radarRings"];

export const isPresetActive = (filters: Filters, preset: QuickPreset): boolean =>
  ARRAY_FILTER_KEYS.every((key) => {
    const patchVals = preset.patch[key] as string[] | undefined;
    if (!patchVals || patchVals.length === 0) return true;
    const current = filters[key] as string[];
    return patchVals.every((v) => current.includes(v));
  });

export const togglePreset = (filters: Filters, preset: QuickPreset): Filters => {
  const active = isPresetActive(filters, preset);
  const next = { ...filters };
  for (const key of ARRAY_FILTER_KEYS) {
    const patchVals = preset.patch[key] as string[] | undefined;
    if (!patchVals || patchVals.length === 0) continue;
    const current = filters[key] as string[];
    if (active) {
      (next[key] as string[]) = current.filter((v) => !patchVals.includes(v));
    } else {
      (next[key] as string[]) = [...new Set([...current, ...patchVals])];
    }
  }
  return next;
};

export const countActiveFilters = (filters: Filters): number =>
  (filters.query.trim() ? 1 : 0) +
  filters.categories.length +
  filters.ecosystems.length +
  filters.tags.length +
  filters.verdicts.length +
  filters.radarRings.length;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const haystack = (tool: Tool) =>
  fold(
    [tool.name, tool.description, tool.sommelier?.description, tool.sommelier?.intro, ...tool.tags, ...(tool.sommelier?.topics ?? [])]
      .filter(Boolean)
      .join(" "),
  );

const includesAll = (selected: string[], values: string[]) => selected.every((s) => values.includes(s));

/** Filtros combinam com E entre grupos; vereditos e anéis do radar aceitam qualquer item selecionado. */
export const filterTools = (tools: Tool[], filters: Filters): Tool[] => {
  const terms = fold(filters.query).split(/\s+/).filter(Boolean);
  return tools.filter((tool) => {
    if (!includesAll(filters.categories, tool.categories)) return false;
    if (!includesAll(filters.ecosystems, tool.ecosystems)) return false;
    if (!includesAll(filters.tags, tool.tags)) return false;
    if (filters.verdicts.length > 0 && (!tool.sommelier || !filters.verdicts.includes(tool.sommelier.verdict))) return false;
    if (filters.radarRings.length > 0 && !filters.radarRings.includes(tool.radar.ring)) return false;
    if (terms.length === 0) return true;
    const text = haystack(tool);
    return terms.every((t) => text.includes(t));
  });
};

const byName = (a: Tool, b: Tool) => a.name.localeCompare(b.name, "pt-BR");

const timestamp = (iso: string): number => {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
};

/** Ordena ferramentas pelo critério selecionado com desempate determinístico. */
export const sortTools = (tools: Tool[], sort: SortOption = "votes"): Tool[] =>
  [...tools].sort((a, b) => {
    switch (sort) {
      case "health":
        return (b.sommelier?.health.score ?? -1) - (a.sommelier?.health.score ?? -1) || b.votes.score - a.votes.score || byName(a, b);
      case "stars":
        return (b.sommelier?.stars ?? -1) - (a.sommelier?.stars ?? -1) || b.votes.score - a.votes.score || byName(a, b);
      case "recent":
        return timestamp(b.createdAt) - timestamp(a.createdAt) || b.number - a.number || byName(a, b);
      case "votes":
      default:
        return b.votes.score - a.votes.score || byName(a, b);
    }
  });

/** Entradas da taxonomia que aparecem em pelo menos uma ferramenta, com contagem. */
export const facetCounts = (entries: TaxonomyEntry[], tools: Tool[], pick: (t: Tool) => string[]) =>
  entries
    .map((entry) => ({ ...entry, count: tools.filter((t) => pick(t).includes(entry.id)).length }))
    .filter((e) => e.count > 0);

export const findEntry = (entries: TaxonomyEntry[], id: string) => entries.find((e) => e.id === id);

/** Garante href seguro mesmo que o JSON seja editado à mão. */
export const safeHref = (url: string | null | undefined): string | undefined => {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
};
