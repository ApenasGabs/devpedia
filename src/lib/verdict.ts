import type { VerdictLevel } from "../types";

export const VERDICT_META: Record<VerdictLevel | "none", { label: string; color: string }> = {
  green: { label: "vale testar", color: "#22c55e" },
  yellow: { label: "com ressalvas", color: "#facc15" },
  red: { label: "hype/abandonada", color: "#f43f5e" },
  none: { label: "sem avaliação", color: "#64748b" },
};
