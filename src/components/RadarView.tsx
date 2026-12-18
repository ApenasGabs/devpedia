import { useMemo, useState } from "react";
import { SUBMIT_URL, catalog, findEntry, taxonomy } from "../lib/catalog";
import {
  EMPTY_RADAR_FILTERS,
  RADAR_QUADRANTS,
  RING_RADII,
  computeRadarBlips,
  filterRadarTools,
  type RadarBlip,
  type RadarFilters,
  type RadarOriginFilter,
  type RadarQuickTag,
} from "../lib/radarUtils";
import { toolHref } from "../lib/useHashRoute";
import { VERDICT_META } from "../lib/verdict";
import type { RadarRing } from "../types";
import Icon from "./Icon";
import { Dot } from "./ui";

type RadarViewMode = "radar" | "columns";

const SVG_SIZE = 520;
const CENTER = 260;

const QUICK_TAGS: { id: RadarQuickTag; label: string }[] = [
  { id: "open-source", label: "Open Source" },
  { id: "self-hosted", label: "Self-Hosted" },
  { id: "ia-mcp", label: "IA & MCP" },
];

const ORIGIN_OPTIONS: { id: RadarOriginFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "moderacao", label: "Moderação" },
  { id: "sommelier", label: "Sommelier" },
];

const formatIndex = (n: number) => String(n).padStart(2, "0");

interface RadarSvgProps {
  blips: RadarBlip[];
  activeSlug: string | null;
  onSelectRing: (ring: RadarRing) => void;
  onHoverSlug: (slug: string | null, ring?: RadarRing) => void;
}

const RadarSvg = ({ blips, activeSlug, onSelectRing, onHoverSlug }: RadarSvgProps) => {
  const activeBlip = activeSlug ? blips.find((b) => b.tool.slug === activeSlug) ?? null : null;

  // Posiciona tooltip dentro do viewBox sem cortar nas bordas
  const tooltipPos = useMemo(() => {
    if (!activeBlip) return null;
    const width = 206;
    const height = 68;
    const x = activeBlip.x > CENTER + 40 ? activeBlip.x - width - 14 : Math.min(SVG_SIZE - width - 10, activeBlip.x + 14);
    const y = Math.max(12, Math.min(SVG_SIZE - height - 12, activeBlip.y - height / 2));
    return { x, y, width, height };
  }, [activeBlip]);

  return (
    <div className="relative flex flex-col gap-4 rounded-2xl border border-line bg-panel/40 p-4 sm:p-5">
      <div className="relative mx-auto w-full max-w-[520px]">
        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          role="img"
          aria-label={`Radar de tecnologia concêntrico com ${blips.length} ferramentas distribuídas em 4 anéis e 4 quadrantes.`}
          className="h-auto w-full select-none overflow-visible"
        >
          {/* Eixos dos quadrantes */}
          <line x1={CENTER} y1={28} x2={CENTER} y2={SVG_SIZE - 28} stroke="#243047" strokeWidth={1} />
          <line x1={28} y1={CENTER} x2={SVG_SIZE - 28} y2={CENTER} stroke="#243047" strokeWidth={1} />

          {/* Rótulos dos 4 quadrantes */}
          <text x={14} y={24} className="fill-muted font-mono text-[10px] uppercase tracking-widest">
            Frontend &amp; Mobile
          </text>
          <text x={SVG_SIZE - 14} y={24} textAnchor="end" className="fill-muted font-mono text-[10px] uppercase tracking-widest">
            Backend &amp; Dados
          </text>
          <text x={14} y={SVG_SIZE - 12} className="fill-muted font-mono text-[10px] uppercase tracking-widest">
            DevOps &amp; Self-Host
          </text>
          <text x={SVG_SIZE - 14} y={SVG_SIZE - 12} textAnchor="end" className="fill-muted font-mono text-[10px] uppercase tracking-widest">
            IA, MCP &amp; QA
          </text>

          {/* 4 Anéis concêntricos (de fora para dentro para preenchimento limpo) */}
          {[...taxonomy.radar].reverse().map((ring) => {
            const meta = RING_RADII[ring.id];
            return (
              <g key={ring.id}>
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={meta.outer}
                  fill={meta.color}
                  fillOpacity={0.035}
                  stroke={meta.color}
                  strokeOpacity={0.35}
                  strokeWidth={1.25}
                />
                <text
                  x={CENTER}
                  y={CENTER - meta.outer + 15}
                  textAnchor="middle"
                  fill={meta.color}
                  className="font-mono text-[10px] font-semibold uppercase tracking-widest opacity-90"
                >
                  {ring.label}
                </text>
              </g>
            );
          })}

          {/* Blips numerados */}
          {blips.map((blip) => {
            const isActive = blip.tool.slug === activeSlug;
            const ringEntry = findEntry(taxonomy.radar, blip.ring);
            const health = blip.tool.sommelier?.health.score;
            const label = `#${formatIndex(blip.index)} ${blip.tool.name} — ${ringEntry?.label ?? blip.ring}${
              health != null ? `, saúde ${Math.round(health)}/100` : ""
            }`;

            return (
              <g
                key={blip.tool.slug}
                role="button"
                tabIndex={0}
                aria-label={label}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => onHoverSlug(blip.tool.slug, blip.ring)}
                onMouseLeave={() => onHoverSlug(null)}
                onFocus={() => {
                  onSelectRing(blip.ring);
                  onHoverSlug(blip.tool.slug, blip.ring);
                }}
                onBlur={() => onHoverSlug(null)}
                onClick={() => {
                  window.location.hash = toolHref(blip.tool.slug);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    window.location.hash = toolHref(blip.tool.slug);
                  }
                }}
              >
                {isActive && (
                  <circle
                    cx={blip.x}
                    cy={blip.y}
                    r={16}
                    fill={blip.color}
                    fillOpacity={0.18}
                    stroke={blip.color}
                    strokeWidth={1.5}
                  />
                )}
                <circle
                  cx={blip.x}
                  cy={blip.y}
                  r={10.5}
                  fill={blip.color}
                  stroke="#0b0f17"
                  strokeWidth={1.5}
                />
                <text
                  x={blip.x}
                  y={blip.y + 3.5}
                  textAnchor="middle"
                  className="pointer-events-none fill-ink font-mono text-[9.5px] font-bold"
                >
                  {blip.index}
                </text>
              </g>
            );
          })}

          {/* Tooltip sincronizado dentro do SVG */}
          {activeBlip && tooltipPos && (
            <g className="pointer-events-none" transform={`translate(${tooltipPos.x}, ${tooltipPos.y})`}>
              <rect
                width={tooltipPos.width}
                height={tooltipPos.height}
                rx={10}
                fill="#0b0f17"
                fillOpacity={0.95}
                stroke={activeBlip.color}
                strokeWidth={1.25}
              />
              <text x={12} y={22} className="fill-fg font-mono text-[12px] font-semibold">
                #{formatIndex(activeBlip.index)} {activeBlip.tool.name.slice(0, 18)}
              </text>
              <text x={12} y={39} className="fill-muted font-mono text-[10.5px]">
                {findEntry(taxonomy.radar, activeBlip.ring)?.label ?? activeBlip.ring} ·{" "}
                {activeBlip.tool.sommelier?.health.score != null
                  ? `Saúde ${Math.round(activeBlip.tool.sommelier.health.score)}/100`
                  : "Sem avaliação"}
              </text>
              <text x={12} y={55} className="fill-muted font-mono text-[10px]">
                Posição por {activeBlip.tool.radar.source} · ▲ {activeBlip.tool.votes.score}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Rodapé compacto com contagem por anel */}
      <div className="grid grid-cols-2 gap-2 border-t border-line/70 pt-3 sm:grid-cols-4">
        {taxonomy.radar.map((ring) => {
          const count = blips.filter((b) => b.ring === ring.id).length;
          return (
            <button
              key={ring.id}
              type="button"
              onClick={() => onSelectRing(ring.id)}
              className="flex flex-col items-start rounded-lg px-2 py-1 text-left hover:bg-panel-2/60"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-fg">
                <Dot color={ring.color} /> {ring.label}
              </span>
              <span className="pl-3.5 font-mono text-[11px] text-muted">
                {count} {count === 1 ? "ferramenta" : "ferramentas"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface RingListProps {
  blips: RadarBlip[];
  activeRing: RadarRing;
  activeSlug: string | null;
  onSelectRing: (ring: RadarRing) => void;
  onHoverSlug: (slug: string | null) => void;
}

const RingList = ({ blips, activeRing, activeSlug, onSelectRing, onHoverSlug }: RingListProps) => {
  const activeRingMeta = taxonomy.radar.find((r) => r.id === activeRing) ?? taxonomy.radar[0];
  const ringBlips = blips.filter((b) => b.ring === activeRing);

  return (
    <section
      aria-label="Lista sincronizada por anel do radar"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-panel/40 p-4 sm:p-5"
    >
      {/* Abas de anel */}
      <div role="tablist" aria-label="Anéis do radar" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {taxonomy.radar.map((ring) => {
          const count = blips.filter((b) => b.ring === ring.id).length;
          const isSelected = ring.id === activeRing;
          return (
            <button
              key={ring.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectRing(ring.id)}
              style={isSelected ? { borderColor: ring.color } : undefined}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium motion-safe:transition ${
                isSelected ? "bg-panel-2 text-fg" : "border-line bg-ink/50 text-muted hover:text-fg"
              }`}
            >
              <Dot color={ring.color} />
              <span>{ring.label}</span>
              <span className="font-mono text-[11px] opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Descrição do anel ativo */}
      <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
        <p className="font-mono text-xs text-muted">
          <span className="font-semibold uppercase" style={{ color: activeRingMeta.color }}>
            {activeRingMeta.label}
          </span>{" "}
          — {activeRingMeta.description}
        </p>
      </div>

      {/* Linhas escaneáveis */}
      {ringBlips.length === 0 ? (
        <p className="py-8 text-center text-sm italic text-muted">
          Nenhuma ferramenta neste anel com os filtros atuais.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {ringBlips.map((blip) => {
            const { tool } = blip;
            const isActive = tool.slug === activeSlug;
            const primaryCat = tool.categories[0] ? findEntry(taxonomy.categories, tool.categories[0]) : undefined;
            const health = tool.sommelier?.health.score;
            const healthTone =
              health == null
                ? "text-muted"
                : health >= 75
                  ? "text-emerald-400"
                  : health >= 50
                    ? "text-yellow-400"
                    : "text-rose-400";

            return (
              <li key={tool.slug}>
                <a
                  href={toolHref(tool.slug)}
                  onMouseEnter={() => onHoverSlug(tool.slug)}
                  onMouseLeave={() => onHoverSlug(null)}
                  onFocus={() => onHoverSlug(tool.slug)}
                  onBlur={() => onHoverSlug(null)}
                  style={isActive ? { borderColor: blip.color } : undefined}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 motion-safe:transition ${
                    isActive
                      ? "bg-panel-2/90"
                      : "border-line/70 bg-ink/50 hover:border-line hover:bg-panel-2/50"
                  }`}
                >
                  <span
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold"
                    style={{ borderColor: blip.color, color: blip.color }}
                  >
                    {formatIndex(blip.index)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-sm font-medium text-fg">{tool.name}</p>
                    <p className="truncate text-xs text-muted">{primaryCat?.label ?? "Tecnologia"}</p>
                  </div>

                  <span className="hidden rounded-full border border-line bg-panel px-2.5 py-0.5 font-mono text-[11px] text-muted sm:inline-flex">
                    {tool.radar.source}
                  </span>

                  <span className={`font-mono text-xs font-medium ${healthTone}`}>
                    {health != null ? `Saúde ${Math.round(health)}` : "Saúde —"}
                  </span>

                  <span className="inline-flex items-center gap-1 font-mono text-xs text-fg">
                    <Icon name="arrowUp" className="size-3 text-accent" />
                    {tool.votes.score}
                  </span>

                  <Icon name="arrowRight" className="size-3.5 shrink-0 text-muted" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

const FourColumnsView = ({ blips }: { blips: RadarBlip[] }) => (
  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
    {taxonomy.radar.map((ring) => {
      const ringBlips = blips.filter((b) => b.ring === ring.id);
      return (
        <section
          key={ring.id}
          aria-labelledby={`anel-${ring.id}`}
          className="flex flex-col gap-3 rounded-2xl border border-line bg-panel/40 p-4"
        >
          <header>
            <h2
              id={`anel-${ring.id}`}
              className="flex items-center gap-2 font-mono text-lg font-semibold"
              style={{ color: ring.color }}
            >
              <Dot color={ring.color} /> {ring.label}
              <span className="ml-auto text-sm font-normal text-muted">{ringBlips.length}</span>
            </h2>
            <p className="mt-1 text-sm text-muted">{ring.description}</p>
          </header>
          {ringBlips.length === 0 ? (
            <p className="text-sm italic text-muted">Nenhuma ferramenta aqui ainda.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {ringBlips.map(({ index, tool }) => (
                <li key={tool.slug} className="flex items-start gap-2.5 rounded-xl border border-line/60 bg-ink/50 px-3 py-2">
                  <span className="mt-1.5">
                    <Dot color={VERDICT_META[tool.sommelier?.verdict ?? "none"].color} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <a href={toolHref(tool.slug)} className="truncate text-sm font-medium text-fg hover:text-accent">
                      <span className="mr-1.5 font-mono text-xs text-muted">#{formatIndex(index)}</span>
                      {tool.name}
                    </a>
                    <span className="font-mono text-[11px] text-muted">
                      <span className="sr-only">Veredito: {VERDICT_META[tool.sommelier?.verdict ?? "none"].label}. </span>
                      posição por {tool.radar.source} · ▲ {tool.votes.score}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    })}
  </div>
);

const RadarView = () => {
  const [viewMode, setViewMode] = useState<RadarViewMode>("radar");
  const [filters, setFilters] = useState<RadarFilters>(EMPTY_RADAR_FILTERS);
  const [activeRing, setActiveRing] = useState<RadarRing>("adotar");
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  const filteredTools = useMemo(() => filterRadarTools(catalog.tools, filters), [filters]);
  const blips = useMemo(() => computeRadarBlips(filteredTools), [filteredTools]);

  const handleHoverSlug = (slug: string | null, ring?: RadarRing) => {
    setActiveSlug(slug);
    if (slug && ring) setActiveRing(ring);
  };

  return (
    <div className="flex flex-col gap-6 pt-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Radar de tecnologia</h1>
            <p className="font-mono text-xs text-muted">
              Posição definida por curadoria (<code className="text-fg">radar:*</code>) ou inferida via tool-sommelier + votos.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Modo de visualização do radar"
          className="inline-flex shrink-0 self-start rounded-xl border border-line bg-panel/70 p-1"
        >
          <button
            type="button"
            aria-pressed={viewMode === "radar"}
            onClick={() => setViewMode("radar")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium motion-safe:transition ${
              viewMode === "radar" ? "bg-panel-2 text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            <Icon name="radar" className="size-3.5" />
            Radar + Lista
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "columns"}
            onClick={() => setViewMode("columns")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium motion-safe:transition ${
              viewMode === "columns" ? "bg-panel-2 text-fg shadow-sm" : "text-muted hover:text-fg"
            }`}
          >
            <Icon name="grid" className="size-3.5" />
            4 Colunas
          </button>
        </div>
      </header>

      {/* Filtros combináveis */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={filters.quadrant === "all"}
            onClick={() => setFilters((f) => ({ ...f, quadrant: "all" }))}
            className={`inline-flex min-h-[34px] items-center rounded-full border px-3 text-xs font-medium motion-safe:transition ${
              filters.quadrant === "all"
                ? "border-accent bg-accent/15 text-fg"
                : "border-line bg-panel/50 text-muted hover:text-fg"
            }`}
          >
            Todas ({catalog.tools.length})
          </button>
          {RADAR_QUADRANTS.map((q) => {
            const active = filters.quadrant === q.id;
            return (
              <button
                key={q.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilters((f) => ({ ...f, quadrant: active ? "all" : q.id }))}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs motion-safe:transition ${
                  active ? "border-accent bg-accent/15 text-fg" : "border-line bg-panel/50 text-muted hover:text-fg"
                }`}
              >
                <Dot color="#38bdf8" />
                {q.label}
              </button>
            );
          })}

          <span aria-hidden className="mx-1 hidden h-4 w-px bg-line sm:inline-block" />

          {QUICK_TAGS.map((tag) => {
            const active = filters.quickTag === tag.id;
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilters((f) => ({ ...f, quickTag: active ? null : tag.id }))}
                className={`inline-flex min-h-[34px] items-center rounded-full border px-3 text-xs motion-safe:transition ${
                  active ? "border-glow bg-glow/15 text-fg" : "border-line bg-panel/50 text-muted hover:text-fg"
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <span className="font-mono text-xs text-muted">Origem:</span>
          <div role="group" aria-label="Filtrar por origem da posição" className="inline-flex rounded-xl border border-line bg-panel/70 p-1">
            {ORIGIN_OPTIONS.map((opt) => {
              const active = filters.origin === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilters((f) => ({ ...f, origin: opt.id }))}
                  className={`inline-flex min-h-[30px] items-center rounded-lg px-2.5 text-xs motion-safe:transition ${
                    active ? "bg-panel-2 text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Conteúdo principal */}
      {catalog.tools.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-panel/40 p-10 text-center text-muted">
          O radar aparece quando houver ferramentas aprovadas.{" "}
          <a href={SUBMIT_URL} target="_blank" rel="noreferrer" className="text-accent hover:underline">
            Sugira a primeira
          </a>
          .
        </p>
      ) : blips.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-panel/40 p-10 text-center">
          <p className="text-sm text-muted">Nenhuma ferramenta encontrada com estes filtros no radar.</p>
          <button
            type="button"
            onClick={() => setFilters(EMPTY_RADAR_FILTERS)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-panel-2 px-4 text-xs font-medium text-fg hover:border-accent"
          >
            <Icon name="close" className="size-3.5" />
            Limpar filtros
          </button>
        </div>
      ) : viewMode === "radar" ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <RadarSvg
            blips={blips}
            activeSlug={activeSlug}
            onSelectRing={setActiveRing}
            onHoverSlug={handleHoverSlug}
          />
          <RingList
            blips={blips}
            activeRing={activeRing}
            activeSlug={activeSlug}
            onSelectRing={setActiveRing}
            onHoverSlug={(slug) => handleHoverSlug(slug)}
          />
        </div>
      ) : (
        <FourColumnsView blips={blips} />
      )}
    </div>
  );
};

export default RadarView;
