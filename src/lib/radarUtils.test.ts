import { describe, expect, it } from "vitest";
import type { Tool } from "../types";
import { EMPTY_RADAR_FILTERS, classifyQuadrant, computeRadarBlips, filterRadarTools } from "./radarUtils";

const makeTool = (overrides: Partial<Tool>): Tool => ({
  number: 1,
  slug: "tool-a",
  name: "Tool A",
  link: "https://example.com",
  description: "desc",
  category: "ai",
  tags: ["open-source"],
  alternatives: [],
  alternativeLinks: [],
  usage: "",
  issueUrl: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  votes: { ups: 5, downs: 0, score: 5 },
  commentCount: 0,
  sommelier: null,
  categories: ["ai"],
  ecosystems: [],
  radar: { ring: "adotar", source: "sommelier" },
  ...overrides,
});

describe("radarUtils", () => {
  it("handles empty tools safely", () => {
    expect(computeRadarBlips([])).toEqual([]);
  });

  it("classifies quadrants and filters by origin, quadrant and quickTag", () => {
    const tools = [
      makeTool({ slug: "react-lib", categories: ["frontend"], tags: ["open-source"], radar: { ring: "adotar", source: "moderação" } }),
      makeTool({ slug: "mcp-srv", categories: ["mcp"], tags: ["self-hosted"], radar: { ring: "testar", source: "sommelier" } }),
      makeTool({ slug: "pg-orm", categories: ["database"], tags: ["open-source"], radar: { ring: "avaliar", source: "curadoria" } }),
    ];

    expect(classifyQuadrant(tools[0])).toBe("frontend");
    expect(classifyQuadrant(tools[1])).toBe("ia");
    expect(classifyQuadrant(tools[2])).toBe("backend");

    expect(filterRadarTools(tools, EMPTY_RADAR_FILTERS)).toHaveLength(3);
    expect(filterRadarTools(tools, { ...EMPTY_RADAR_FILTERS, origin: "moderacao" })).toHaveLength(2);
    expect(filterRadarTools(tools, { ...EMPTY_RADAR_FILTERS, origin: "sommelier" })).toHaveLength(1);
    expect(filterRadarTools(tools, { ...EMPTY_RADAR_FILTERS, quickTag: "ia-mcp" })).toHaveLength(1);
  });

  it("places blips deterministically with finite coordinates and sequential indices", () => {
    const tools = [
      makeTool({ slug: "a", name: "A", categories: ["frontend"], radar: { ring: "adotar", source: "moderação" }, votes: { ups: 20, downs: 0, score: 20 } }),
      makeTool({ slug: "b", name: "B", categories: ["frontend"], radar: { ring: "adotar", source: "sommelier" }, votes: { ups: 10, downs: 0, score: 10 } }),
      makeTool({ slug: "c", name: "C", categories: ["devops"], radar: { ring: "testar", source: "sommelier" }, votes: { ups: 5, downs: 0, score: 5 } }),
    ];

    const blips = computeRadarBlips(tools);
    expect(blips.map((b) => b.index)).toEqual([1, 2, 3]);
    expect(blips.map((b) => b.tool.slug)).toEqual(["a", "b", "c"]);
    for (const b of blips) {
      expect(Number.isFinite(b.x)).toBe(true);
      expect(Number.isFinite(b.y)).toBe(true);
    }
    const dist = Math.hypot(blips[0].x - blips[1].x, blips[0].y - blips[1].y);
    expect(dist).toBeGreaterThanOrEqual(20);
  });
});
