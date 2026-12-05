import type { ReactNode } from "react";
import type { VerdictLevel } from "../types";

const VERDICT: Record<VerdictLevel, { label: string; className: string }> = {
  green: { label: "🟢 vale testar", className: "border-emerald-500/40 text-emerald-300" },
  yellow: { label: "🟡 com ressalvas", className: "border-yellow-500/40 text-yellow-300" },
  red: { label: "🔴 hype/abandonada", className: "border-rose-500/40 text-rose-300" },
};

export const VerdictBadge = ({ level }: { level: VerdictLevel | undefined }) => {
  if (!level) return null;
  const v = VERDICT[level];
  return <span className={`rounded-full border px-2 py-0.5 text-xs ${v.className}`}>{v.label}</span>;
};

export const Dot = ({ color }: { color: string }) => (
  <span aria-hidden className="inline-block size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
);

interface ChipProps {
  children: ReactNode;
  color?: string;
  pressed?: boolean;
  onClick?: () => void;
}

export const Chip = ({ children, color, pressed, onClick }: ChipProps) => {
  const base = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition";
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
