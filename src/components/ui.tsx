import type { ReactNode } from "react";
import { findEntry, taxonomy } from "../lib/catalog";
import { VERDICT_META } from "../lib/verdict";
import type { RadarRing, ToolAuthor, VerdictLevel } from "../types";
import Icon from "./Icon";

export const Dot = ({ color }: { color: string }) => (
  <span aria-hidden className="inline-block size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
);

const VERDICT_TONE: Record<VerdictLevel, string> = {
  green: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  yellow: "border-yellow-500/40 bg-yellow-500/10 text-yellow-300",
  red: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

export const VerdictBadge = ({ level }: { level: VerdictLevel | undefined }) => {
  if (!level) return null;
  const v = VERDICT_META[level];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${VERDICT_TONE[level]}`}>
      <Dot color={v.color} />
      {v.label}
    </span>
  );
};

export const RadarBadge = ({ ring }: { ring: RadarRing }) => {
  const entry = findEntry(taxonomy.radar, ring);
  const label = entry?.label ?? ring;
  const color = entry?.color ?? "#8d9bb3";
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-panel-2/80 px-2 py-0.5 font-mono text-[11px] text-fg whitespace-nowrap"
      title={`Anel do Radar: ${label}`}
    >
      <Dot color={color} />
      {label}
    </span>
  );
};

export const HealthBar = ({ score }: { score: number | null | undefined }) => {
  if (score == null) {
    return <span className="font-mono text-[11px] text-muted">saúde —</span>;
  }
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const barColor = clamped >= 75 ? "bg-emerald-400" : clamped >= 50 ? "bg-yellow-400" : "bg-rose-400";
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted" title={`Saúde do repositório: ${clamped}/100`}>
      <span aria-hidden className="h-1.5 w-10 overflow-hidden rounded-full bg-line">
        <span className={`block h-full rounded-full ${barColor}`} style={{ width: `${clamped}%` }} />
      </span>
      <span className="text-fg">{clamped}</span>
      <span className="opacity-60">/100</span>
    </span>
  );
};

const initials = (login: string) => login.replace(/^@/, "").slice(0, 2).toUpperCase() || "?";

export const AuthorBadge = ({ author }: { author: ToolAuthor | null | undefined }) => {
  if (!author?.login) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs text-muted" title={`Sugerido por @${author.login}`}>
      {author.avatarUrl ? (
        <img
          src={author.avatarUrl}
          alt=""
          loading="lazy"
          className="size-4 shrink-0 rounded-full border border-line object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-line bg-panel-2 text-[9px] font-semibold text-fg"
        >
          {initials(author.login)}
        </span>
      )}
      <span className="truncate">@{author.login}</span>
    </span>
  );
};

interface ChipProps {
  children: ReactNode;
  color?: string;
  pressed?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}

export const Chip = ({ children, color, pressed, onClick, onRemove, removeLabel }: ChipProps) => {
  const base = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs motion-safe:transition";
  const tone = pressed ? "border-accent bg-accent/15 text-fg" : "border-line bg-panel/60 text-muted hover:text-fg";
  const content = (
    <>
      {color && <Dot color={color} />}
      {children}
    </>
  );
  if (onRemove) {
    return (
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className={`${base} border-accent/60 bg-accent/10 text-fg hover:border-accent hover:bg-accent/20`}
      >
        {content}
        <Icon name="close" className="size-3 opacity-80" />
      </button>
    );
  }
  if (!onClick) return <span className={`${base} border-line text-muted`}>{content}</span>;
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`${base} ${tone}`}>
      {content}
    </button>
  );
};
