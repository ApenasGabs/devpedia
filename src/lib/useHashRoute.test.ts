import { describe, expect, it } from "vitest";
import { graphHref, parseHash, toolHref } from "./useHashRoute";

describe("useHashRoute", () => {
  it("parses catalogo, grafo, radar and ferramenta routes", () => {
    expect(parseHash("")).toEqual({ view: "catalogo" });
    expect(parseHash("#/")).toEqual({ view: "catalogo" });
    expect(parseHash("#/grafo")).toEqual({ view: "grafo" });
    expect(parseHash("#/grafo?focus=drizzle-orm")).toEqual({ view: "grafo", focus: "drizzle-orm" });
    expect(parseHash("#/radar")).toEqual({ view: "radar" });
    expect(parseHash("#/ferramenta/drizzle-orm")).toEqual({ view: "ferramenta", slug: "drizzle-orm" });
    expect(parseHash("#/ferramenta/my%20tool?tab=1")).toEqual({ view: "ferramenta", slug: "my tool" });
  });

  it("builds safe hash links", () => {
    expect(toolHref("drizzle-orm")).toBe("#/ferramenta/drizzle-orm");
    expect(graphHref()).toBe("#/grafo");
    expect(graphHref("drizzle-orm")).toBe("#/grafo?focus=drizzle-orm");
  });
});
