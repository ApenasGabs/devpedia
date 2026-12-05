// Layout de forças simples (repulsão + molas + gravidade ao centro), sem dependências.

export interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fixed?: boolean;
}

export interface SimEdge {
  source: string;
  target: string;
}

const REPULSION = 2600;
const SPRING = 0.02;
const SPRING_LENGTH = 70;
const GRAVITY = 0.012;
const DAMPING = 0.82;
const MIN_DIST = 1;

export const initialPositions = <T extends { id: string; radius: number }>(nodes: T[], spread = 260): (T & SimNode)[] =>
  nodes.map((n, i) => {
    // espiral determinística: mesmo catálogo → mesmo desenho
    const angle = i * 2.399963;
    const r = spread * Math.sqrt((i + 0.5) / Math.max(nodes.length, 1));
    return { ...n, x: Math.cos(angle) * r, y: Math.sin(angle) * r, vx: 0, vy: 0 };
  });

/** Avança a simulação um passo. Retorna a energia cinética total (para saber quando parar). */
export const step = (nodes: SimNode[], edges: SimEdge[]): number => {
  const byId = new Map(nodes.map((n) => [n.id, n]));

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dist2 = Math.max(dx * dx + dy * dy, MIN_DIST);
      const dist = Math.sqrt(dist2);
      const force = REPULSION / dist2;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }
  }

  for (const e of edges) {
    const a = byId.get(e.source);
    const b = byId.get(e.target);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(Math.sqrt(dx * dx + dy * dy), MIN_DIST);
    const force = (dist - SPRING_LENGTH - a.radius - b.radius) * SPRING;
    const fx = (dx / dist) * force;
    const fy = (dy / dist) * force;
    a.vx += fx;
    a.vy += fy;
    b.vx -= fx;
    b.vy -= fy;
  }

  let energy = 0;
  for (const n of nodes) {
    if (n.fixed) {
      n.vx = 0;
      n.vy = 0;
      continue;
    }
    n.vx = (n.vx - n.x * GRAVITY) * DAMPING;
    n.vy = (n.vy - n.y * GRAVITY) * DAMPING;
    n.x += n.vx;
    n.y += n.vy;
    energy += n.vx * n.vx + n.vy * n.vy;
  }
  return energy;
};

/** Roda até estabilizar (ou até o limite de iterações). */
export const settle = (nodes: SimNode[], edges: SimEdge[], maxIterations = 400, threshold = 0.05): number => {
  let i = 0;
  while (i < maxIterations && step(nodes, edges) > threshold * nodes.length) i++;
  return i;
};

export const hitTest = <T extends SimNode>(nodes: T[], x: number, y: number): T | null => {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    const dx = n.x - x;
    const dy = n.y - y;
    if (dx * dx + dy * dy <= (n.radius + 4) ** 2) return n;
  }
  return null;
};
