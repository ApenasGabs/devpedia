import rawCatalog from "../data/catalog.json";
import rawTaxonomy from "../../taxonomy/taxonomy.json";
import type { Catalog, Filters, Taxonomy, TaxonomyEntry, Tool } from "../types";

export const catalog = rawCatalog as unknown as Catalog;
export const taxonomy = rawTaxonomy as unknown as Taxonomy;

const REPO = catalog.repo || "ApenasGabs/devpedia";
export const SUBMIT_URL = `https://github.com/${REPO}/issues/new?template=sugerir-ferramenta.yml`;
export const REPO_URL = `https://github.com/${REPO}`;

export const EMPTY_FILTERS: Filters = { query: "", categories: [], ecosystems: [], tags: [] };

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

/** Filtros combinam com E: cada grupo selecionado precisa estar presente na ferramenta. */
export const filterTools = (tools: Tool[], filters: Filters): Tool[] => {
  const terms = fold(filters.query).split(/\s+/).filter(Boolean);
  return tools.filter((tool) => {
    if (!includesAll(filters.categories, tool.categories)) return false;
    if (!includesAll(filters.ecosystems, tool.ecosystems)) return false;
    if (!includesAll(filters.tags, tool.tags)) return false;
    if (terms.length === 0) return true;
    const text = haystack(tool);
    return terms.every((t) => text.includes(t));
  });
};

/** Ordena por votos e, no empate, por nome. */
export const sortTools = (tools: Tool[]): Tool[] =>
  [...tools].sort((a, b) => b.votes.score - a.votes.score || a.name.localeCompare(b.name, "pt-BR"));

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
