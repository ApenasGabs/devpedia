export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export const formatNumber = (n: number) => new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(n);
