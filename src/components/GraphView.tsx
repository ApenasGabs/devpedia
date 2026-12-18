import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SUBMIT_URL, catalog, findEntry, safeHref, taxonomy } from "../lib/catalog";
import { hitTest, initialPositions, settle, type SimNode } from "../lib/forceLayout";
import { formatNumber } from "../lib/format";
import {
  EMPTY_GRAPH_FILTERS,
  computeGraphVisibility,
  isNodeTypeEnabled,
  safeBounds,
  type GraphFilters,
  type GraphQuickTag,
} from "../lib/graphUtils";
import { toolHref } from "../lib/useHashRoute";
import { VERDICT_META } from "../lib/verdict";
import type { GraphNode, Tool, VerdictLevel } from "../types";
import Icon from "./Icon";
import { AuthorBadge, Dot, RadarBadge, VerdictBadge } from "./ui";

type LaidOut = GraphNode & SimNode;
type ViewMode = "canvas" | "outline";

const HEIGHT = 580;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
const FIT_PADDING = 72;

interface View {
  x: number;
  y: number;
  k: number;
}

const clampZoom = (k: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));

const radiusOf = (n: GraphNode) =>
  n.type === "tool" ? 5 + Math.sqrt(n.degree) * 1.5 : 9 + Math.sqrt(n.degree) * 2.5;

const useLayout = () =>
  useMemo(() => {
    const nodes = initialPositions(
      catalog.graph.nodes.map((n) => ({ ...n, radius: radiusOf(n) })),
    ) as LaidOut[];
    settle(nodes, catalog.graph.edges);
    const bounds = safeBounds(nodes);
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const bySlug = new Map<string, LaidOut>();
    for (const n of nodes) {
      if (n.type === "tool" && n.slug) bySlug.set(n.slug, n);
    }
    return { nodes, bounds, byId, bySlug };
  }, []);

const QUICK_FILTER_PILLS: { id: GraphQuickTag; label: string }[] = [
  { id: "open-source", label: "Open Source" },
  { id: "self-hosted", label: "Self-Hosted" },
  { id: "ia-mcp", label: "IA & MCP" },
];

interface InspectorPanelProps {
  tool: Tool;
  toolsBySlug: Map<string, Tool>;
  onFocusSlug: (slug: string) => void;
  onClose: () => void;
}

const InspectorPanel = ({ tool, toolsBySlug, onFocusSlug, onClose }: InspectorPanelProps) => {
  const health = tool.sommelier?.health.score ?? null;
  const clampedHealth = health == null ? null : Math.max(0, Math.min(100, Math.round(health)));
  const healthBarColor =
    clampedHealth == null
      ? "bg-line"
      : clampedHealth >= 75
        ? "bg-emerald-400"
        : clampedHealth >= 50
          ? "bg-yellow-400"
          : "bg-rose-400";
  const repoHref = safeHref(tool.link);

  return (
    <aside
      aria-label={`Inspetor de ${tool.name}`}
      className="flex w-full shrink-0 flex-col gap-4 rounded-2xl border border-line bg-panel/90 p-5 lg:w-[352px]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Nó selecionado</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar inspetor"
          className="inline-flex size-7 items-center justify-center rounded-lg border border-transparent text-muted hover:border-line hover:text-fg"
        >
          <Icon name="close" className="size-4" />
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        <h2 className="text-xl font-semibold tracking-tight text-fg">{tool.name}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <VerdictBadge level={tool.sommelier?.verdict} />
          <RadarBadge ring={tool.radar.ring} />
        </div>
      </div>

      <div className="rounded-xl border border-line bg-ink/60 p-3">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-muted">Saúde tool-sommelier</span>
          <span className="font-semibold text-fg">{clampedHealth != null ? `${clampedHealth}/100` : "—"}</span>
        </div>
        <div aria-hidden className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
          <div className={`h-full rounded-full ${healthBarColor}`} style={{ width: `${clampedHealth ?? 0}%` }} />
        </div>
      </div>

      <p className="text-sm leading-relaxed text-muted">
        {tool.description || tool.sommelier?.intro || "Sem descrição detalhada."}
      </p>

      {tool.author?.login && (
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>Sugerida por</span>
          <AuthorBadge author={tool.author} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 border-y border-line/70 py-2.5 font-mono text-xs text-muted">
        <span className="inline-flex items-center gap-1 text-fg">
          <Icon name="arrowUp" className="size-3.5 text-accent" />
          {tool.votes.score} votos
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="message" className="size-3.5" />
          {tool.commentCount} coment.
        </span>
        {tool.sommelier?.stars != null && (
          <span className="inline-flex items-center gap-1">
            <Icon name="star" className="size-3.5 text-yellow-400" />
            {formatNumber(tool.sommelier.stars)}
          </span>
        )}
      </div>

      {(tool.categories.length > 0 || tool.ecosystems.length > 0) && (
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Conectado a</span>
          <div className="flex flex-wrap gap-1.5">
            {tool.categories.map((id) => {
              const cat = findEntry(taxonomy.categories, id);
              return (
                <span
                  key={`cat-${id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink/60 px-2.5 py-0.5 text-xs text-fg"
                >
                  <Dot color={cat?.color ?? "#38bdf8"} />
                  {cat?.label ?? id}
                </span>
              );
            })}
            {tool.ecosystems.map((id) => {
              const eco = findEntry(taxonomy.ecosystems, id);
              return (
                <span
                  key={`eco-${id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink/60 px-2.5 py-0.5 text-xs text-muted"
                >
                  <Dot color={eco?.color ?? "#fbbf24"} />
                  {eco?.label ?? id}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Alternativas diretas ({tool.alternativeLinks.length})
        </span>
        {tool.alternativeLinks.length === 0 ? (
          <p className="text-xs italic text-muted">Nenhuma alternativa direta registrada.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {tool.alternativeLinks.map((alt) => {
              const target = alt.slug ? toolsBySlug.get(alt.slug) : undefined;
              const verdict = target?.sommelier?.verdict ?? "none";
              const verdictMeta = VERDICT_META[verdict];
              const altHealth = target?.sommelier?.health.score;
              return (
                <li
                  key={alt.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line/80 bg-ink/50 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Dot color={verdictMeta.color} />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-medium text-fg">{alt.name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {target
                          ? `${verdictMeta.label}${altHealth != null ? ` · Saúde ${Math.round(altHealth)}` : ""}`
                          : "Fora do catálogo"}
                      </p>
                    </div>
                  </div>
                  {target && (
                    <button
                      type="button"
                      onClick={() => onFocusSlug(target.slug)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-mono text-xs text-accent hover:bg-accent/10"
                    >
                      Focar →
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-2">
        <a
          href={toolHref(tool.slug)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-ink hover:brightness-110"
        >
          Abrir página completa
          <Icon name="arrowRight" className="size-4" />
        </a>
        {repoHref && (
          <a
            href={repoHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-line bg-ink/60 px-4 py-2 text-xs font-medium text-fg hover:border-accent/60"
          >
            Abrir repositório no GitHub
            <Icon name="external" className="size-3.5" />
          </a>
        )}
      </div>
    </aside>
  );
};

interface GraphCanvasProps {
  focusSlug?: string;
}

const GraphCanvas = ({ focusSlug }: GraphCanvasProps) => {
  const { nodes, bounds, byId, bySlug } = useLayout();
  const toolsBySlug = useMemo(() => new Map(catalog.tools.map((t) => [t.slug, t])), []);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [userView, setUserView] = useState<View | null>(null);
  const [filters, setFilters] = useState<GraphFilters>(EMPTY_GRAPH_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    focusSlug ? bySlug.get(focusSlug)?.id ?? null : null,
  );
  const [hover, setHover] = useState<LaidOut | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const fit = useMemo<View>(() => {
    const w = Math.max(bounds.maxX - bounds.minX, 1);
    const h = Math.max(bounds.maxY - bounds.minY, 1);
    const k = clampZoom(Math.min((width - FIT_PADDING * 2) / w, (HEIGHT - FIT_PADDING * 2) / h));
    return {
      k,
      x: -((bounds.minX + bounds.maxX) / 2) * k,
      y: -((bounds.minY + bounds.maxY) / 2) * k,
    };
  }, [bounds, width]);

  const view = userView ?? fit;
  const setView = (update: (v: View) => View) => setUserView((v) => update(v ?? fit));

  const focusNode = useCallback(
    (node: LaidOut) => {
      setSelectedId(node.id);
      const k = Math.max(fit.k, 1.15);
      setUserView({ k, x: -node.x * k, y: -node.y * k });
    },
    [fit.k],
  );

  const focusBySlug = useCallback(
    (slug: string) => {
      const target = bySlug.get(slug);
      if (target) focusNode(target);
    },
    [bySlug, focusNode],
  );

  useEffect(() => {
    if (!focusSlug) return;
    const target = bySlug.get(focusSlug);
    if (target) {
      setSelectedId(target.id);
      const k = Math.max(fit.k, 1.15);
      setUserView({ k, x: -target.x * k, y: -target.y * k });
    }
  }, [focusSlug, bySlug, fit.k]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const visibility = useMemo(
    () =>
      computeGraphVisibility(
        nodes,
        catalog.graph.edges,
        toolsBySlug,
        filters,
        selectedId ?? hover?.id ?? null,
      ),
    [nodes, toolsBySlug, filters, selectedId, hover],
  );

  const toWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: (clientX - rect.left - width / 2 - view.x) / view.k,
      y: (clientY - rect.top - HEIGHT / 2 - view.y) / view.k,
    };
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

    const focus = visibility.activeIds;
    const dim = (id: string) => (focus && !focus.has(id) ? 0.14 : 1);

    for (const e of visibility.visibleEdges) {
      const a = byId.get(e.source);
      const b = byId.get(e.target);
      if (!a || !b) continue;
      if (!isNodeTypeEnabled(a.type, filters) || !isNodeTypeEnabled(b.type, filters)) continue;
      const isSelectedEdge = selectedId && (e.source === selectedId || e.target === selectedId);
      ctx.globalAlpha = Math.min(dim(a.id), dim(b.id)) * (e.kind === "alternative" ? 0.92 : isSelectedEdge ? 0.7 : 0.35);
      ctx.strokeStyle =
        e.kind === "alternative"
          ? "#f472b6"
          : isSelectedEdge && e.kind === "ecosystem"
            ? "#fbbf24"
            : isSelectedEdge && e.kind === "category"
              ? "#38bdf8"
              : "#64748b";
      ctx.setLineDash(e.kind === "alternative" ? [4 / view.k, 4 / view.k] : []);
      ctx.lineWidth = (isSelectedEdge ? 1.6 : 1) / view.k;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (const n of nodes) {
      if (!isNodeTypeEnabled(n.type, filters)) continue;
      const isSelected = n.id === selectedId;
      const isHovered = n.id === hover?.id;
      ctx.globalAlpha = dim(n.id);

      if (isSelected) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius + 7 / view.k, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2 / view.k;
        ctx.stroke();
      }

      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();

      if (n.type !== "tool" || isSelected) {
        ctx.strokeStyle = isSelected ? "#eef2fa" : "#0b0f17";
        ctx.lineWidth = 2 / view.k;
        ctx.stroke();
      }

      const showLabel = n.type !== "tool" || view.k > 1.15 || focus?.has(n.id) || isHovered || isSelected;
      if (showLabel) {
        ctx.fillStyle = n.type === "tool" ? "#eef2fa" : n.color;
        ctx.font = `${n.type === "tool" ? (isSelected ? 600 : 400) : 600} ${12 / view.k}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.fillText(n.label, n.x, n.y + n.radius + 14 / view.k);
      }
    }
    ctx.globalAlpha = 1;
  }, [nodes, visibility, byId, width, view, hover, selectedId, filters]);

  const visibleNodes = useMemo(
    () => nodes.filter((n) => isNodeTypeEnabled(n.type, filters)),
    [nodes, filters],
  );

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
    setHover(hitTest(visibleNodes, p.x, p.y));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const wasDrag = drag.current?.moved;
    drag.current = null;
    if (wasDrag) return;
    const p = toWorld(e.clientX, e.clientY);
    const hit = hitTest(visibleNodes, p.x, p.y);
    if (!hit) {
      setSelectedId(null);
      return;
    }
    if (hit.type === "tool") {
      focusNode(hit);
    } else {
      setSelectedId(hit.id);
    }
  };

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

  const selectedNode = selectedId ? byId.get(selectedId) : undefined;
  const selectedTool = selectedNode?.type === "tool" && selectedNode.slug ? toolsBySlug.get(selectedNode.slug) : undefined;

  return (
    <div className="flex flex-col items-stretch gap-4 lg:flex-row">
      <div ref={wrapRef} className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-line bg-panel/40">
        {/* Barra flutuante de filtros */}
        <div className="absolute inset-x-3 top-3 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-ink/90 p-2 backdrop-blur-md">
          <div className="relative min-w-[160px] flex-1 sm:max-w-[220px]">
            <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              placeholder="Buscar nó..."
              aria-label="Buscar nó no grafo"
              className="h-8 w-full rounded-lg border border-line bg-panel/80 pl-8 pr-2 text-xs text-fg placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={filters.showCategories}
              onClick={() => setFilters((f) => ({ ...f, showCategories: !f.showCategories }))}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs motion-safe:transition ${
                filters.showCategories ? "border-sky-400/60 bg-sky-400/15 text-fg" : "border-line bg-panel/50 text-muted"
              }`}
            >
              <Dot color="#38bdf8" /> Categorias
            </button>
            <button
              type="button"
              aria-pressed={filters.showEcosystems}
              onClick={() => setFilters((f) => ({ ...f, showEcosystems: !f.showEcosystems }))}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs motion-safe:transition ${
                filters.showEcosystems ? "border-amber-400/60 bg-amber-400/15 text-fg" : "border-line bg-panel/50 text-muted"
              }`}
            >
              <Dot color="#fbbf24" /> Ecossistemas
            </button>
            <button
              type="button"
              aria-pressed={filters.showAlternatives}
              onClick={() => setFilters((f) => ({ ...f, showAlternatives: !f.showAlternatives }))}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs motion-safe:transition ${
                filters.showAlternatives ? "border-pink-400/60 bg-pink-400/15 text-fg" : "border-line bg-panel/50 text-muted"
              }`}
            >
              <Dot color="#f472b6" /> Alternativas
            </button>
          </div>

          <select
            aria-label="Filtrar por veredito"
            value={filters.verdict}
            onChange={(e) => setFilters((f) => ({ ...f, verdict: e.target.value as VerdictLevel | "all" }))}
            className="h-8 rounded-lg border border-line bg-panel/80 px-2.5 text-xs text-fg focus:border-accent focus:outline-none"
          >
            <option value="all">Veredito: Todos</option>
            <option value="green">Vale testar</option>
            <option value="yellow">Com ressalvas</option>
            <option value="red">Hype / abandonada</option>
          </select>

          <div className="flex flex-wrap items-center gap-1">
            {QUICK_FILTER_PILLS.map((pill) => {
              const active = filters.quickTag === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setFilters((f) => ({ ...f, quickTag: f.quickTag === pill.id ? null : pill.id }))
                  }
                  className={`inline-flex h-8 items-center rounded-full border px-2.5 text-xs motion-safe:transition ${
                    active ? "border-accent bg-accent/15 text-fg" : "border-line bg-panel/50 text-muted hover:text-fg"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Grafo com ${catalog.stats.tools} ferramentas ligadas a categorias e ecossistemas. Use o modo Mapa texto para navegação acessível.`}
          style={{
            width,
            height: HEIGHT,
            cursor: hover ? "pointer" : drag.current ? "grabbing" : "grab",
            touchAction: "none",
          }}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, moved: false };
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => setHover(null)}
        />

        {/* Legenda compacta */}
        <div className="pointer-events-none absolute bottom-3 left-3 hidden flex-col gap-1 rounded-xl border border-line bg-ink/85 px-3 py-2 font-mono text-[11px] text-muted backdrop-blur-sm sm:flex">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              <Dot color="#22c55e" /> Ferramenta (veredito)
            </span>
            <span className="flex items-center gap-1.5">
              <Dot color="#38bdf8" /> Categoria / Eco
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-4 border-t border-dashed border-pink-400" /> Alternativas
            </span>
          </div>
          <span>Clique em um nó para inspecionar · Arraste para mover · Role para zoom</span>
        </div>

        {/* Controles de zoom */}
        <div className="absolute bottom-3 right-3 flex gap-1 rounded-xl border border-line bg-ink/85 p-1 backdrop-blur-sm">
          {[
            { label: "Aproximar", text: "+", k: 1.25 },
            { label: "Afastar", text: "−", k: 0.8 },
          ].map((b) => (
            <button
              key={b.text}
              type="button"
              aria-label={b.label}
              onClick={() => setView((v) => ({ x: v.x * b.k, y: v.y * b.k, k: clampZoom(v.k * b.k) }))}
              className="size-8 rounded-lg border border-transparent text-sm text-fg hover:border-line hover:bg-panel"
            >
              {b.text}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setUserView(null);
              setSelectedId(null);
            }}
            className="h-8 rounded-lg border border-transparent px-2.5 text-xs text-fg hover:border-line hover:bg-panel"
          >
            Centralizar
          </button>
        </div>
      </div>

      {selectedTool && (
        <InspectorPanel
          tool={selectedTool}
          toolsBySlug={toolsBySlug}
          onFocusSlug={focusBySlug}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
};

/** Alternativa textual ao canvas: categorias e suas ferramentas. */
const GraphOutline = () => (
  <section aria-labelledby="mapa-texto" className="flex flex-col gap-3">
    <h2 id="mapa-texto" className="font-mono text-sm uppercase tracking-wider text-muted">
      Mapa em texto acessível
    </h2>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {taxonomy.categories.map((cat) => {
        const tools = catalog.tools.filter((t) => t.categories.includes(cat.id));
        if (tools.length === 0) return null;
        return (
          <div key={cat.id} className="rounded-xl border border-line bg-panel/40 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <Dot color={cat.color} /> {cat.label}
              <span className="ml-auto font-mono text-xs font-normal text-muted">{tools.length}</span>
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2 text-sm">
              {tools.map((t) => (
                <li key={t.slug}>
                  <a
                    href={toolHref(t.slug)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line/70 bg-ink/50 px-2.5 py-1 text-xs text-fg hover:border-accent hover:text-accent"
                  >
                    <Dot color={VERDICT_META[t.sommelier?.verdict ?? "none"].color} />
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

const GraphView = ({ focusSlug }: { focusSlug?: string }) => {
  const [mode, setMode] = useState<ViewMode>("canvas");

  return (
    <div className="flex flex-col gap-6 pt-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Grafo de ferramentas</h1>
          <p className="font-mono text-xs text-muted">
            {catalog.graph.nodes.length} nós · {catalog.graph.edges.length} ligações entre categorias, ecossistemas e alternativas
          </p>
        </div>

        <div
          role="group"
          aria-label="Modo de visualização do grafo"
          className="inline-flex self-start rounded-xl border border-line bg-panel/70 p-1"
        >
          <button
            type="button"
            aria-pressed={mode === "canvas"}
            onClick={() => setMode("canvas")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium motion-safe:transition ${
              mode === "canvas" ? "bg-panel-2 text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            <Icon name="network" className="size-3.5" />
            Grafo 2D
          </button>
          <button
            type="button"
            aria-pressed={mode === "outline"}
            onClick={() => setMode("outline")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium motion-safe:transition ${
              mode === "outline" ? "bg-panel-2 text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            <Icon name="list" className="size-3.5" />
            Mapa texto (A11y)
          </button>
        </div>
      </header>

      {catalog.graph.nodes.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-panel/40 p-10 text-center text-muted">
          O grafo aparece quando houver ferramentas aprovadas.{" "}
          <a href={SUBMIT_URL} target="_blank" rel="noreferrer" className="text-accent hover:underline">
            Sugira a primeira
          </a>
          .
        </p>
      ) : mode === "canvas" ? (
        <GraphCanvas focusSlug={focusSlug} />
      ) : (
        <GraphOutline />
      )}
    </div>
  );
};

export default GraphView;
