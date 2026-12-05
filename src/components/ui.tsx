import type { ReactNode } from "react";
import { VERDICT_META } from "../lib/verdict";
import type { VerdictLevel } from "../types";

export const Dot = ({ color }: { color: string }) => (
  <span aria-hidden className="inline-block size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
);

const VERDICT_TONE: Record<VerdictLevel, string> = {
  green: "border-emerald-500/40 text-emerald-300",
  yellow: "border-yellow-500/40 text-yellow-300",
  red: "border-rose-500/40 text-rose-300",
};

export const VerdictBadge = ({ level }: { level: VerdictLevel | undefined }) => {
  if (!level) return null;
  const v = VERDICT_META[level];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap ${VERDICT_TONE[level]}`}>
      <Dot color={v.color} />
      {v.label}
    </span>
  );
};

interface ChipProps {
  children: ReactNode;
  color?: string;
  pressed?: boolean;
  onClick?: () => void;
}

export const Chip = ({ children, color, pressed, onClick }: ChipProps) => {
  const base = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs motion-safe:transition";
  const tone = pressed ? "border-accent bg-accent/15 text-fg" : "border-line text-muted hover:text-fg";
  const content = (
    <>
      {color && <Dot color={color} />}
      {children}
    </>
  );
  if (!onClick) return <span className={`${base} border-line text-muted`}>{content}</span>;
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`${base} ${tone}`}>
      {content}
    </button>
  );
};
