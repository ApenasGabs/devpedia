// Monta o grafo ferramenta ↔ categoria ↔ ecossistema ↔ alternativas.

const VERDICT_COLORS = { green: "#22c55e", yellow: "#facc15", red: "#f43f5e" };
const DEFAULT_TOOL_COLOR = "#e2e8f0";

const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export const buildGraph = (tools, taxonomy) => {
  const nodes = new Map();
  const edges = [];
  const edgeKeys = new Set();

  const addEdge = (source, target, kind) => {
    const key = [source, target].sort().join("|") + `|${kind}`;
    if (edgeKeys.has(key) || source === target) return;
    edgeKeys.add(key);
    edges.push({ source, target, kind });
  };

  const categoryById = new Map(taxonomy.categories.map((c) => [c.id, c]));
  const ecosystemById = new Map(taxonomy.ecosystems.map((e) => [e.id, e]));
  const toolByName = new Map(tools.map((t) => [normalize(t.name), t]));

  for (const tool of tools) {
    nodes.set(`tool:${tool.slug}`, {
      id: `tool:${tool.slug}`,
      type: "tool",
      label: tool.name,
      slug: tool.slug,
      color: VERDICT_COLORS[tool.sommelier?.verdict] ?? DEFAULT_TOOL_COLOR,
    });
  }

  for (const tool of tools) {
    const toolId = `tool:${tool.slug}`;
    for (const catId of tool.categories) {
      const cat = categoryById.get(catId);
      if (!cat) continue;
      nodes.set(`cat:${cat.id}`, { id: `cat:${cat.id}`, type: "category", label: cat.label, color: cat.color });
      addEdge(toolId, `cat:${cat.id}`, "category");
    }
    for (const ecoId of tool.ecosystems) {
      const eco = ecosystemById.get(ecoId);
      if (!eco) continue;
      nodes.set(`eco:${eco.id}`, { id: `eco:${eco.id}`, type: "ecosystem", label: eco.label, color: eco.color });
      addEdge(toolId, `eco:${eco.id}`, "ecosystem");
    }
    for (const alt of tool.alternatives) {
      const other = toolByName.get(normalize(alt));
      if (other) addEdge(toolId, `tool:${other.slug}`, "alternative");
    }
  }

  const degree = new Map();
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }

  return {
    nodes: [...nodes.values()].map((n) => ({ ...n, degree: degree.get(n.id) ?? 0 })),
    edges,
  };
};

/** Liga cada alternativa citada a uma ferramenta do catálogo quando existir. */
export const resolveAlternatives = (tools) => {
  const bySlugName = new Map(tools.map((t) => [normalize(t.name), t.slug]));
  return tools.map((t) => ({
    ...t,
    alternativeLinks: t.alternatives.map((name) => ({ name, slug: bySlugName.get(normalize(name)) ?? null })),
  }));
};
