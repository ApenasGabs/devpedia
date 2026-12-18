import { sortTools, taxonomy } from "./catalog";
import type { RadarRing, Tool } from "../types";

export type RadarQuadrantId = "frontend" | "backend" | "devops" | "ia";
export type RadarOriginFilter = "all" | "moderacao" | "sommelier";
export type RadarQuickTag = "open-source" | "self-hosted" | "ia-mcp";

export interface RadarQuadrantMeta {
  id: RadarQuadrantId;
  label: string;
  categories: string[];
  startAngle: number;
  endAngle: number;
}

export const RADAR_QUADRANTS: RadarQuadrantMeta[] = [
  {
    id: "frontend",
    label: "Frontend & Mobile",
    categories: ["frontend", "mobile", "design"],
    startAngle: Math.PI,
    endAngle: 1.5 * Math.PI,
  },
  {
    id: "backend",
    label: "Backend & Dados",
    categories: ["backend", "database", "data"],
    startAngle: 1.5 * Math.PI,
    endAngle: 2 * Math.PI,
  },
  {
    id: "devops",
    label: "DevOps & Self-Host",
    categories: ["devops", "selfhost", "observability", "security"],
    startAngle: 0.5 * Math.PI,
    endAngle: Math.PI,
  },
  {
    id: "ia",
    label: "IA, MCP & QA",
    categories: ["ai", "mcp", "testing", "automation", "productivity", "learning"],
    startAngle: 0,
    endAngle: 0.5 * Math.PI,
  },
];

export const RING_RADII: Record<RadarRing, { inner: number; outer: number; color: string }> = {
  adotar: { inner: 14, outer: 62, color: "#22c55e" },
  testar: { inner: 62, outer: 114, color: "#38bdf8" },
  avaliar: { inner: 114, outer: 166, color: "#facc15" },
  evitar: { inner: 166, outer: 216, color: "#f43f5e" },
};

const QUADRANT_BY_CATEGORY = new Map<string, RadarQuadrantId>();
for (const q of RADAR_QUADRANTS) {
  for (const cat of q.categories) QUADRANT_BY_CATEGORY.set(cat, q.id);
}

export const classifyQuadrant = (tool: Tool): RadarQuadrantId => {
  for (const cat of tool.categories) {
    const q = QUADRANT_BY_CATEGORY.get(cat);
    if (q) return q;
  }
  return "ia";
};

export interface RadarFilters {
  quadrant: RadarQuadrantId | "all";
  origin: RadarOriginFilter;
  quickTag: RadarQuickTag | null;
}

export const EMPTY_RADAR_FILTERS: RadarFilters = {
  quadrant: "all",
  origin: "all",
  quickTag: null,
};

export const isModerationSource = (source: string): boolean =>
  source === "moderação" || source === "curadoria";

export const filterRadarTools = (tools: Tool[], filters: RadarFilters): Tool[] =>
  tools.filter((tool) => {
    if (filters.quadrant !== "all" && classifyQuadrant(tool) !== filters.quadrant) return false;
    if (filters.origin === "moderacao" && !isModerationSource(tool.radar.source)) return false;
    if (filters.origin === "sommelier" && tool.radar.source !== "sommelier") return false;
    if (filters.quickTag === "open-source" && !tool.tags.includes("open-source")) return false;
    if (filters.quickTag === "self-hosted" && !tool.tags.includes("self-hosted")) return false;
    if (filters.quickTag === "ia-mcp" && !tool.categories.some((c) => c === "ai" || c === "mcp")) return false;
    return true;
  });

export interface RadarBlip {
  index: number;
  tool: Tool;
  ring: RadarRing;
  quadrant: RadarQuadrantId;
  x: number;
  y: number;
  color: string;
}

const hashString = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/**
 * Posiciona blips deterministicamente dentro dos 4 anéis e 4 quadrantes,
 * evitando sobreposição grosseira e mantendo numeração sincronizada com a lista.
 */
export const computeRadarBlips = (tools: Tool[], center = 260): RadarBlip[] => {
  if (tools.length === 0) return [];

  const ordered: Tool[] = [];
  for (const ring of taxonomy.radar) {
    const inRing = sortTools(
      tools.filter((t) => t.radar.ring === ring.id),
      "votes",
    );
    ordered.push(...inRing);
  }

  const buckets = new Map<string, { index: number; tool: Tool; ring: RadarRing; quadrant: RadarQuadrantId }[]>();
  ordered.forEach((tool, idx) => {
    const ring = tool.radar.ring;
    const quadrant = classifyQuadrant(tool);
    const key = `${ring}:${quadrant}`;
    const list = buckets.get(key) ?? [];
    list.push({ index: idx + 1, tool, ring, quadrant });
    buckets.set(key, list);
  });

  const blips: RadarBlip[] = [];
  const anglePad = 0.16;

  for (const q of RADAR_QUADRANTS) {
    for (const ringEntry of taxonomy.radar) {
      const ring = ringEntry.id;
      const items = buckets.get(`${ring}:${q.id}`) ?? [];
      if (items.length === 0) continue;

      const { inner, outer, color } = RING_RADII[ring];
      const rMin = inner + 10;
      const rMax = outer - 10;
      const aMin = q.startAngle + anglePad;
      const aMax = q.endAngle - anglePad;

      items.forEach((item, pos) => {
        const fracA = (pos + 0.5) / items.length;
        const jitter = ((hashString(item.tool.slug) % 100) / 100 - 0.5) * 0.08;
        const angle = Math.min(aMax, Math.max(aMin, aMin + fracA * (aMax - aMin) + jitter));
        const radialBand = items.length > 2 ? (pos % 3) / 2 : (pos % 2) * 0.4 + 0.3;
        const r = rMin + radialBand * Math.max(rMax - rMin, 4);
        blips.push({
          index: item.index,
          tool: item.tool,
          ring,
          quadrant: q.id,
          x: center + Math.cos(angle) * r,
          y: center + Math.sin(angle) * r,
          color,
        });
      });
    }
  }

  // Separação determinística leve para evitar sobreposição de blips próximos
  const minDist = 22;
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < blips.length; i++) {
      for (let j = i + 1; j < blips.length; j++) {
        const a = blips[i];
        const b = blips[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < minDist) {
          const push = (minDist - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
  }

  return blips.sort((a, b) => a.index - b.index);
};
