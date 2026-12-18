import { describe, expect, it } from "vitest";
import type { GraphEdge, GraphNode, Tool } from "../types";
import { EMPTY_GRAPH_FILTERS, computeGraphVisibility, safeBounds } from "./graphUtils";

const makeTool = (overrides: Partial<Tool>): Tool => ({
  number: 1,
  slug: "drizzle-orm",
  name: "drizzle-orm",
  link: "https://github.com/drizzle-team/drizzle-orm",
  description: "TypeScript ORM",
  category: "database",
  tags: ["open-source"],
  alternatives: ["prisma"],
  alternativeLinks: [{ name: "prisma", slug: "prisma" }],
  usage: "",
  issueUrl: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  votes: { ups: 10, downs: 0, score: 10 },
  commentCount: 2,
  sommelier: null,
  categories: ["database"],
  ecosystems: ["javascript"],
  radar: { ring: "adotar", source: "moderação" },
  ...overrides,
});

describe("graphUtils", () => {
  it("computes finite bounds for empty and populated graphs", () => {
    expect(safeBounds([])).toEqual({ minX: -120, maxX: 120, minY: -120, maxY: 120 });
    const b = safeBounds([{ x: 10, y: 20, radius: 5 }]);
    expect(Number.isFinite(b.minX)).toBe(true);
    expect(b).toEqual({ minX: 5, maxX: 15, minY: 15, maxY: 43 });
  });

  it("filters edges and focuses selected node neighbors", () => {
    const nodes: GraphNode[] = [
      { id: "tool:drizzle-orm", type: "tool", label: "drizzle-orm", color: "#22c55e", degree: 2, slug: "drizzle-orm" },
      { id: "tool:prisma", type: "tool", label: "prisma", color: "#facc15", degree: 1, slug: "prisma" },
      { id: "cat:database", type: "category", label: "Banco de dados", color: "#60a5fa", degree: 2 },
    ];
    const edges: GraphEdge[] = [
      { source: "tool:drizzle-orm", target: "cat:database", kind: "category" },
      { source: "tool:drizzle-orm", target: "tool:prisma", kind: "alternative" },
    ];
    const toolsBySlug = new Map<string, Tool>([
      ["drizzle-orm", makeTool({ slug: "drizzle-orm", tags: ["open-source"] })],
      ["prisma", makeTool({ slug: "prisma", name: "prisma", tags: ["self-hosted"] })],
    ]);

    const selected = computeGraphVisibility(nodes, edges, toolsBySlug, EMPTY_GRAPH_FILTERS, "tool:drizzle-orm");
    expect(selected.visibleEdges).toHaveLength(2);
    expect(selected.activeIds?.has("tool:prisma")).toBe(true);
    expect(selected.activeIds?.has("cat:database")).toBe(true);

    const noAlt = computeGraphVisibility(
      nodes,
      edges,
      toolsBySlug,
      { ...EMPTY_GRAPH_FILTERS, showAlternatives: false, quickTag: "open-source" },
      null,
    );
    expect(noAlt.visibleEdges).toHaveLength(1);
    expect(noAlt.activeIds?.has("tool:drizzle-orm")).toBe(true);
    expect(noAlt.activeIds?.has("tool:prisma")).toBe(false);
  });
});
