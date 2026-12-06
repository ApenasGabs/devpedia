import { describe, expect, it } from "vitest";
import type { Tool } from "../types";
import { EMPTY_FILTERS, facetCounts, filterTools, safeHref, sortTools } from "./catalog";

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

const drizzle = tool({ slug: "drizzle", name: "Drizzle ORM", description: "ORM tipado", categories: ["database"], ecosystems: ["javascript"], tags: ["open-source"], votes: { ups: 3, downs: 0, score: 3 } });
const uptime = tool({ slug: "uptime", name: "Uptime Kuma", description: "Monitoramento self-hosted", categories: ["observability", "selfhost"], ecosystems: ["docker"], tags: ["self-hosted", "open-source"] });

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
});

describe("helpers", () => {
  it("ordena por votos e nome", () => {
    expect(sortTools([uptime, drizzle]).map((t) => t.slug)).toEqual(["drizzle", "uptime"]);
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
});
