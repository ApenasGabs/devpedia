import { useEffect, useMemo, useRef, useState } from "react";
import { SUBMIT_URL, catalog, taxonomy } from "../lib/catalog";
import { hitTest, initialPositions, settle, type SimNode } from "../lib/forceLayout";
import { toolHref } from "../lib/useHashRoute";
import type { GraphNode } from "../types";
import { Dot } from "./ui";

type LaidOut = GraphNode & SimNode;

const HEIGHT = 560;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;

const FIT_PADDING = 70;

interface View {
  x: number;
  y: number;
  k: number;
}

const clampZoom = (k: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));

const radiusOf = (n: GraphNode) => (n.type === "tool" ? 5 + Math.sqrt(n.degree) * 1.5 : 9 + Math.sqrt(n.degree) * 2.5);

const useLayout = () =>
  useMemo(() => {
    const nodes = initialPositions(catalog.graph.nodes.map((n) => ({ ...n, radius: radiusOf(n) }))) as LaidOut[];
    settle(nodes, catalog.graph.edges);
    const neighbors = new Map<string, Set<string>>(nodes.map((n) => [n.id, new Set([n.id])]));
    for (const e of catalog.graph.edges) {
      neighbors.get(e.source)?.add(e.target);
      neighbors.get(e.target)?.add(e.source);
    }
    const xs = nodes.flatMap((n) => [n.x - n.radius, n.x + n.radius]);
    const ys = nodes.flatMap((n) => [n.y - n.radius, n.y + n.radius + 18]);
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
    return { nodes, neighbors, bounds, byId: new Map(nodes.map((n) => [n.id, n])) };
  }, []);

const GraphCanvas = () => {
  const { nodes, neighbors, bounds, byId } = useLayout();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  // view null = enquadramento automático (recalculado quando a largura muda)
  const [userView, setUserView] = useState<View | null>(null);
  const fit = useMemo<View>(() => {
    const w = Math.max(bounds.maxX - bounds.minX, 1);
    const h = Math.max(bounds.maxY - bounds.minY, 1);
    const k = clampZoom(Math.min((width - FIT_PADDING * 2) / w, (HEIGHT - FIT_PADDING * 2) / h));
    return { k, x: -((bounds.minX + bounds.maxX) / 2) * k, y: -((bounds.minY + bounds.maxY) / 2) * k };
  }, [bounds, width]);
  const view = userView ?? fit;
  const setView = (update: (v: View) => View) => setUserView((v) => update(v ?? fit));
  const [hover, setHover] = useState<LaidOut | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left - width / 2 - view.x) / view.k, y: (clientY - rect.top - HEIGHT / 2 - view.y) / view.k };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, HEIGHT);
    ctx.translate(width / 2 + view.x, HEIGHT / 2 + view.y);
    ctx.scale(view.k, view.k);

    const focus = hover ? neighbors.get(hover.id) : null;
    const dim = (id: string) => (focus && !focus.has(id) ? 0.15 : 1);

    for (const e of catalog.graph.edges) {
      const a = byId.get(e.source);
      const b = byId.get(e.target);
      if (!a || !b) continue;
      ctx.globalAlpha = Math.min(dim(a.id), dim(b.id)) * (e.kind === "alternative" ? 0.9 : 0.35);
      ctx.strokeStyle = e.kind === "alternative" ? "#f472b6" : "#64748b";
      ctx.setLineDash(e.kind === "alternative" ? [4, 4] : []);
      ctx.lineWidth = 1 / view.k;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (const n of nodes) {
      ctx.globalAlpha = dim(n.id);
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
      if (n.type !== "tool") {
        ctx.strokeStyle = "#0b0f17";
        ctx.lineWidth = 2 / view.k;
        ctx.stroke();
      }
      const showLabel = n.type !== "tool" || view.k > 1.2 || focus?.has(n.id);
      if (showLabel) {
        ctx.fillStyle = n.type === "tool" ? "#e2e8f0" : n.color;
        ctx.font = `${n.type === "tool" ? 400 : 600} ${12 / view.k}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.fillText(n.label, n.x, n.y + n.radius + 13 / view.k);
      }
    }
    ctx.globalAlpha = 1;
  }, [nodes, neighbors, byId, width, view, hover]);

  const onPointerMove = (e: React.PointerEvent) => {
    if (drag.current) {
      const dx = e.clientX - drag.current.x;
      const dy = e.clientY - drag.current.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.current.moved = true;
      drag.current.x = e.clientX;
      drag.current.y = e.clientY;
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
      return;
    }
    const p = toWorld(e.clientX, e.clientY);
    setHover(hitTest(nodes, p.x, p.y));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const wasDrag = drag.current?.moved;
    drag.current = null;
    if (wasDrag) return;
    const p = toWorld(e.clientX, e.clientY);
    const hit = hitTest(nodes, p.x, p.y);
    if (hit?.type === "tool" && hit.slug) window.location.hash = toolHref(hit.slug);
  };

  // listener nativo não-passivo: com onWheel do React o zoom também rolaria a página
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setUserView((current) => {
        const v = current ?? fit;
        return { x: v.x * factor, y: v.y * factor, k: clampZoom(v.k * factor) };
      });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [fit]);

  return (
    <div ref={wrapRef} className="relative overflow-hidden rounded-xl border border-line bg-panel/40">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Grafo com ${catalog.stats.tools} ferramentas ligadas a categorias e ecossistemas. Lista em texto abaixo.`}
        style={{ width, height: HEIGHT, cursor: hover?.type === "tool" ? "pointer" : drag.current ? "grabbing" : "grab", touchAction: "none" }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => setHover(null)}
      />
      <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1 font-mono text-xs text-muted">
        <span className="flex items-center gap-2"><Dot color="#22c55e" /> ferramenta (cor = veredito)</span>
        <span className="flex items-center gap-2"><span className="inline-block w-4 border-t border-dashed border-pink-400" /> alternativas</span>
        <span>arraste para mover · role para zoom</span>
      </div>
      <div className="absolute bottom-3 right-3 flex gap-1">
        {[
          { label: "Aproximar", text: "+", k: 1.25 },
          { label: "Afastar", text: "−", k: 0.8 },
        ].map((b) => (
          <button
            key={b.text}
            type="button"
            aria-label={b.label}
            onClick={() => setView((v) => ({ x: v.x * b.k, y: v.y * b.k, k: clampZoom(v.k * b.k) }))}
            className="size-8 rounded-md border border-line bg-ink text-fg hover:border-accent"
          >
            {b.text}
          </button>
        ))}
        <button type="button" onClick={() => setUserView(null)} className="h-8 rounded-md border border-line bg-ink px-2 text-xs text-fg hover:border-accent">
          Centralizar
        </button>
      </div>
    </div>
  );
};

/** Alternativa textual ao canvas: categorias e suas ferramentas. */
const GraphOutline = () => (
  <section aria-labelledby="mapa-texto" className="flex flex-col gap-3">
    <h2 id="mapa-texto" className="font-mono text-sm uppercase tracking-wider text-muted">
      Mapa em texto
    </h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {taxonomy.categories.map((cat) => {
        const tools = catalog.tools.filter((t) => t.categories.includes(cat.id));
        if (tools.length === 0) return null;
        return (
          <div key={cat.id} className="rounded-lg border border-line p-3">
            <h3 className="flex items-center gap-2 text-sm font-medium text-fg">
              <Dot color={cat.color} /> {cat.label}
            </h3>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {tools.map((t) => (
                <li key={t.slug}>
                  <a href={toolHref(t.slug)} className="text-muted underline-offset-2 hover:text-fg hover:underline">
                    {t.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  </section>
);

const GraphView = () => (
  <div className="flex flex-col gap-8 pt-6">
    <header>
      <h1 className="text-3xl font-semibold text-fg">Grafo de ferramentas</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Ferramentas ligadas às suas categorias e ecossistemas. Linhas tracejadas conectam alternativas citadas nas sugestões.
      </p>
    </header>
    {catalog.graph.nodes.length === 0 ? (
      <p className="rounded-xl border border-dashed border-line p-10 text-center text-muted">
        O grafo aparece quando houver ferramentas aprovadas.{" "}
        <a href={SUBMIT_URL} target="_blank" rel="noreferrer" className="text-accent hover:underline">
          Sugira a primeira
        </a>
        .
      </p>
    ) : (
      <>
        <GraphCanvas />
        <GraphOutline />
      </>
    )}
  </div>
);

export default GraphView;
