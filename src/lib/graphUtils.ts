import type { GraphEdge, GraphNode, Tool, VerdictLevel } from "../types";

export type GraphQuickTag = "open-source" | "self-hosted" | "ia-mcp";

export interface GraphFilters {
  query: string;
  showCategories: boolean;
  showEcosystems: boolean;
  showAlternatives: boolean;
  verdict: VerdictLevel | "all";
  quickTag: GraphQuickTag | null;
}

export const EMPTY_GRAPH_FILTERS: GraphFilters = {
  query: "",
  showCategories: true,
  showEcosystems: true,
  showAlternatives: true,
  verdict: "all",
  quickTag: null,
};

export interface GraphBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Calcula bounding box seguro mesmo para grafos vazios (sem Infinity/NaN). */
export const safeBounds = (nodes: { x: number; y: number; radius: number }[]): GraphBounds => {
  if (nodes.length === 0) {
    return { minX: -120, maxX: 120, minY: -120, maxY: 120 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    if (n.x - n.radius < minX) minX = n.x - n.radius;
    if (n.x + n.radius > maxX) maxX = n.x + n.radius;
    if (n.y - n.radius < minY) minY = n.y - n.radius;
    if (n.y + n.radius + 18 > maxY) maxY = n.y + n.radius + 18;
  }
  return { minX, maxX, minY, maxY };
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const matchesToolGraphFilters = (tool: Tool, filters: GraphFilters): boolean => {
  if (filters.verdict !== "all" && tool.sommelier?.verdict !== filters.verdict) return false;
  if (filters.quickTag === "open-source" && !tool.tags.includes("open-source")) return false;
  if (filters.quickTag === "self-hosted" && !tool.tags.includes("self-hosted")) return false;
  if (filters.quickTag === "ia-mcp" && !tool.categories.some((c) => c === "ai" || c === "mcp")) return false;
  const q = fold(filters.query.trim());
  if (q) {
    const text = fold(`${tool.name} ${tool.slug} ${tool.description} ${tool.tags.join(" ")}`);
    if (!text.includes(q)) return false;
  }
  return true;
};

export const isEdgeKindEnabled = (kind: GraphEdge["kind"], filters: GraphFilters): boolean => {
  if (kind === "category") return filters.showCategories;
  if (kind === "ecosystem") return filters.showEcosystems;
  return filters.showAlternatives;
};

export const isNodeTypeEnabled = (type: GraphNode["type"], filters: GraphFilters): boolean => {
  if (type === "category") return filters.showCategories;
  if (type === "ecosystem") return filters.showEcosystems;
  return true;
};

export interface GraphVisibility {
  visibleEdges: GraphEdge[];
  activeIds: Set<string> | null;
  hasFilter: boolean;
}

/**
 * Calcula arestas visíveis e conjunto de nós destacados (por seleção ou filtro).
 * Se `activeIds` for null, todos os nós habilitados ficam com opacidade total.
 */
export const computeGraphVisibility = (
  nodes: GraphNode[],
  edges: GraphEdge[],
  toolsBySlug: Map<string, Tool>,
  filters: GraphFilters,
  selectedId: string | null,
): GraphVisibility => {
  const visibleEdges = edges.filter((e) => isEdgeKindEnabled(e.kind, filters));
  const q = fold(filters.query.trim());
  const hasFilter = Boolean(q || filters.verdict !== "all" || filters.quickTag !== null);

  if (selectedId) {
    const focus = new Set<string>([selectedId]);
    for (const e of visibleEdges) {
      if (e.source === selectedId) focus.add(e.target);
      if (e.target === selectedId) focus.add(e.source);
    }
    return { visibleEdges, activeIds: focus, hasFilter };
  }

  if (!hasFilter) {
    return { visibleEdges, activeIds: null, hasFilter: false };
  }

  const matched = new Set<string>();
  for (const n of nodes) {
    if (!isNodeTypeEnabled(n.type, filters)) continue;
    if (n.type === "tool" && n.slug) {
      const tool = toolsBySlug.get(n.slug);
      if (tool && matchesToolGraphFilters(tool, filters)) matched.add(n.id);
    } else if (q && fold(n.label).includes(q)) {
      matched.add(n.id);
    }
  }

  const active = new Set<string>(matched);
  for (const e of visibleEdges) {
    if (matched.has(e.source)) active.add(e.target);
    if (matched.has(e.target)) active.add(e.source);
  }

  return { visibleEdges, activeIds: active, hasFilter };
};
