import { describe, expect, it } from "vitest";
import type { Tool } from "../types";
import { EMPTY_FILTERS, QUICK_PRESETS, countActiveFilters, facetCounts, filterTools, isPresetActive, safeHref, sortTools, togglePreset } from "./catalog";

const tool = (over: Partial<Tool>): Tool => ({
  number: 1,
  slug: "x",
  name: "X",
  link: "https://x.dev",
  description: "",
  category: "",
  tags: [],
  alternatives: [],
  alternativeLinks: [],
  usage: "",
  issueUrl: null,
  createdAt: "",
  updatedAt: "",
  votes: { ups: 0, downs: 0, score: 0 },
  commentCount: 0,
  sommelier: null,
  categories: [],
  ecosystems: [],
  radar: { ring: "avaliar", source: "padrão" },
  ...over,
});

const drizzle = tool({
  number: 1,
  slug: "drizzle",
  name: "Drizzle ORM",
  description: "ORM tipado",
  categories: ["database"],
  ecosystems: ["javascript"],
  tags: ["open-source", "biblioteca"],
  createdAt: "2026-12-01T00:00:00Z",
  votes: { ups: 3, downs: 0, score: 3 },
  radar: { ring: "adotar", source: "moderação" },
  sommelier: {
    evaluatedAt: "2026-12-02T00:00:00Z",
    via: "github",
    confidence: "high",
    repoUrl: "https://github.com/drizzle-team/drizzle-orm",
    fullName: "drizzle-team/drizzle-orm",
    description: "TypeScript ORM",
    homepage: null,
    language: "TypeScript",
    topics: ["orm"],
    stars: 25000,
    license: "Apache-2.0",
    pushedAt: "2026-12-01T00:00:00Z",
    archived: false,
    intro: null,
    features: [],
    gettingStarted: null,
    health: { score: 92, hypeFlags: [], abandoned: false },
    verdict: "green",
    verdictReasons: [],
  },
});
const uptime = tool({
  number: 2,
  slug: "uptime",
  name: "Uptime Kuma",
  description: "Monitoramento self-hosted",
  categories: ["observability", "selfhost"],
  ecosystems: ["docker"],
  tags: ["self-hosted", "open-source", "docker"],
  createdAt: "2026-12-10T00:00:00Z",
  radar: { ring: "testar", source: "sommelier" },
  sommelier: {
    evaluatedAt: "2026-12-10T00:00:00Z",
    via: "github",
    confidence: "high",
    repoUrl: "https://github.com/louislam/uptime-kuma",
    fullName: "louislam/uptime-kuma",
    description: "Self-hosted monitoring",
    homepage: null,
    language: "JavaScript",
    topics: ["monitoring"],
    stars: 60000,
    license: "MIT",
    pushedAt: "2026-12-10T00:00:00Z",
    archived: false,
    intro: null,
    features: [],
    gettingStarted: null,
    health: { score: 85, hypeFlags: [], abandoned: false },
    verdict: "yellow",
    verdictReasons: [],
  },
});
const noSommelier = tool({
  number: 3,
  slug: "manual",
  name: "Manual Tool",
  description: "Ferramenta sem sommelier",
  categories: ["mcp"],
  tags: ["mcp-server"],
  createdAt: "2026-12-05T00:00:00Z",
  radar: { ring: "avaliar", source: "padrão" },
});

describe("filterTools", () => {
  it("retorna tudo sem filtros", () => {
    expect(filterTools([drizzle, uptime], EMPTY_FILTERS)).toHaveLength(2);
  });
  it("busca sem acento e por vários termos", () => {
    expect(filterTools([drizzle, uptime], { ...EMPTY_FILTERS, query: "MONITORAMENTO self" })).toEqual([uptime]);
    expect(filterTools([drizzle, uptime], { ...EMPTY_FILTERS, query: "órm" })).toEqual([drizzle]);
  });
  it("combina grupos com E", () => {
    expect(filterTools([drizzle, uptime], { ...EMPTY_FILTERS, tags: ["open-source"], categories: ["selfhost"] })).toEqual([uptime]);
    expect(filterTools([drizzle, uptime], { ...EMPTY_FILTERS, ecosystems: ["docker", "javascript"] })).toEqual([]);
  });
  it("filtra por verdicts e radarRings", () => {
    expect(filterTools([drizzle, uptime, noSommelier], { ...EMPTY_FILTERS, verdicts: ["green"] })).toEqual([drizzle]);
    expect(filterTools([drizzle, uptime, noSommelier], { ...EMPTY_FILTERS, verdicts: ["green", "yellow"] })).toEqual([drizzle, uptime]);
    expect(filterTools([drizzle, uptime, noSommelier], { ...EMPTY_FILTERS, radarRings: ["adotar", "testar"] })).toEqual([drizzle, uptime]);
    expect(filterTools([drizzle, uptime, noSommelier], { ...EMPTY_FILTERS, categories: ["selfhost"], verdicts: ["yellow"], radarRings: ["testar"] })).toEqual([uptime]);
  });
  it("expõe QUICK_PRESETS funcionais", () => {
    expect(QUICK_PRESETS.map((p) => p.id)).toEqual(["open-source", "self-hosted", "ia-mcp", "roda-local", "docker", "vale-testar"]);
    const valeTestar = QUICK_PRESETS.find((p) => p.id === "vale-testar")!;
    expect(filterTools([drizzle, uptime, noSommelier], { ...EMPTY_FILTERS, ...valeTestar.patch })).toEqual([drizzle, uptime]);
  });
});

describe("helpers", () => {
  it("ordena por votos, saúde, estrelas e recentes", () => {
    expect(sortTools([uptime, drizzle], "votes").map((t) => t.slug)).toEqual(["drizzle", "uptime"]);
    expect(sortTools([uptime, drizzle, noSommelier], "health").map((t) => t.slug)).toEqual(["drizzle", "uptime", "manual"]);
    expect(sortTools([drizzle, uptime, noSommelier], "stars").map((t) => t.slug)).toEqual(["uptime", "drizzle", "manual"]);
    expect(sortTools([drizzle, noSommelier, uptime], "recent").map((t) => t.slug)).toEqual(["uptime", "manual", "drizzle"]);
  });
  it("conta facetas presentes", () => {
    const counts = facetCounts([{ id: "database", label: "DB", color: "" }, { id: "ai", label: "IA", color: "" }], [drizzle, uptime], (t) => t.categories);
    expect(counts).toEqual([{ id: "database", label: "DB", color: "", count: 1 }]);
  });
  it("safeHref bloqueia esquemas perigosos", () => {
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref("https://ok.dev")).toBe("https://ok.dev/");
    expect(safeHref(null)).toBeUndefined();
  });
  it("alterna quick presets e conta filtros ativos", () => {
    const iaMcp = QUICK_PRESETS.find((p) => p.id === "ia-mcp")!;
    expect(isPresetActive(EMPTY_FILTERS, iaMcp)).toBe(false);
    const applied = togglePreset(EMPTY_FILTERS, iaMcp);
    expect(applied.categories).toEqual(["ai", "mcp"]);
    expect(isPresetActive(applied, iaMcp)).toBe(true);
    expect(countActiveFilters(applied)).toBe(2);
    const removed = togglePreset(applied, iaMcp);
    expect(removed.categories).toEqual([]);
    expect(countActiveFilters({ ...EMPTY_FILTERS, query: "mcp", verdicts: ["green"] })).toBe(2);
  });
});
