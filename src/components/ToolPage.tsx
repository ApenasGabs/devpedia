import { useEffect, useRef, useState, type ReactNode } from "react";
import { catalog, findEntry, safeHref, taxonomy } from "../lib/catalog";
import { formatDate, formatNumber } from "../lib/format";
import { graphHref, toolHref } from "../lib/useHashRoute";
import { VERDICT_META } from "../lib/verdict";
import type { SommelierEnrichment, Tool, ToolAuthor } from "../types";
import Comments from "./Comments";
import Icon from "./Icon";
import { Chip, Dot, RadarBadge, VerdictBadge } from "./ui";

const HIGHLIGHT_TAGS = new Set([
  "open-source",
  "self-hosted",
  "roda-local",
  "docker",
  "mcp-server",
  "agente-ia",
]);

const copyText = async (text: string): Promise<boolean> => {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback para execCommand abaixo quando Clipboard API é bloqueada
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

const healthTone = (score: number) => {
  if (score >= 75) return { label: "Excelente", text: "text-emerald-400", bar: "bg-emerald-400" };
  if (score >= 50) return { label: "Regular", text: "text-yellow-400", bar: "bg-yellow-400" };
  return { label: "Crítica", text: "text-rose-400", bar: "bg-rose-400" };
};

const healthFlagsSummary = (s: SommelierEnrichment): string => {
  if (s.archived) return "Repositório arquivado";
  if (s.health.abandoned) return "Sem atividade recente";
  if (s.health.hypeFlags.length > 0) return s.health.hypeFlags.join(" · ");
  return "Zero flags de hype · Ativo";
};

const initials = (login: string) => login.replace(/^@/, "").slice(0, 2).toUpperCase() || "?";

const SectionHeading = ({ title, right }: { title: string; right?: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted">{title}</h2>
    {right}
  </div>
);

const AuthorCredit = ({ author }: { author: ToolAuthor | null | undefined }) => {
  if (!author?.login) return null;
  const profileUrl = safeHref(author.url);
  const avatarUrl = safeHref(author.avatarUrl);

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-1.5 text-xs text-muted">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          loading="lazy"
          className="size-5 shrink-0 rounded-full border border-line object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-line bg-panel-2 font-mono text-[10px] font-semibold text-fg"
        >
          {initials(author.login)}
        </span>
      )}
      <span>Sugerida por</span>
      {profileUrl ? (
        <a
          href={profileUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="font-mono font-medium text-accent hover:underline"
        >
          @{author.login}
          <span className="sr-only"> (abre perfil no GitHub em nova aba)</span>
        </a>
      ) : (
        <span className="font-mono font-medium text-fg">@{author.login}</span>
      )}
    </div>
  );
};

const QuickstartBlock = ({ section, steps }: { section: string; steps: string[] }) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const code = steps.join("\n");

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyText(code);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Como começar · Quickstart" />
      <div className="overflow-hidden rounded-xl border border-line bg-ink">
        <div className="flex items-center justify-between gap-3 border-b border-line bg-panel/80 px-4 py-2.5">
          <span className="truncate font-mono text-xs text-muted">
            bash · {section}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Comandos copiados" : "Copiar comandos de quickstart"}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs transition ${
              copied
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : "border-line bg-panel-2/80 text-fg hover:border-accent"
            }`}
          >
            <Icon name={copied ? "check" : "copy"} className="size-3.5" />
            {copied ? "Copiado!" : "Copiar"}
          </button>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-fg">
          <code>{code}</code>
        </pre>
        <span className="sr-only" aria-live="polite">
          {copied ? "Comandos copiados para a área de transferência." : ""}
        </span>
      </div>
    </section>
  );
};

const SommelierAuditCard = ({ tool }: { tool: Tool }) => {
  const s = tool.sommelier;
  const radarLabel = findEntry(taxonomy.radar, tool.radar.ring)?.label ?? tool.radar.ring;
  const score = s ? Math.max(0, Math.min(100, Math.round(s.health.score))) : null;
  const tone = score !== null ? healthTone(score) : null;

  const facts: [string, string][] = [
    ["Estrelas", s ? formatNumber(s.stars) : "—"],
    ["Linguagem", s?.language ?? "—"],
    ["Licença", s?.license ?? "sem licença"],
    ["Último push", s ? formatDate(s.pushedAt) : "—"],
    ["Votos issue", `+${tool.votes.ups} / -${tool.votes.downs}`],
    ["Anel Radar", radarLabel],
  ];

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-panel/80 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-fg">
          <Icon name="sparkles" className="size-4 text-glow" />
          Auditoria tool-sommelier
        </h2>
        {s ? (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
              s.confidence === "high"
                ? "border-glow/40 bg-glow/10 text-glow"
                : "border-line bg-panel-2 text-muted"
            }`}
          >
            {s.confidence === "high" ? "Confiança alta" : "Confiança baixa"}
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-line bg-panel-2 px-2.5 py-0.5 font-mono text-[11px] text-muted">
            Pendente
          </span>
        )}
      </div>

      {s && score !== null && tone ? (
        <div className="flex flex-col gap-2 rounded-lg border border-line bg-ink/70 p-3.5">
          <div className="flex items-center gap-3.5">
            <div className="shrink-0 font-mono leading-none">
              <span className={`text-3xl font-bold ${tone.text}`}>{score}</span>
              <span className="text-xs text-muted">/100</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-medium text-fg">
                Saúde do repositório · {tone.label}
              </span>
              <div aria-hidden className="h-2 w-full overflow-hidden rounded-full bg-line">
                <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${score}%` }} />
              </div>
              <span className="truncate font-mono text-[11px] text-emerald-300/90">
                {healthFlagsSummary(s)}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p className="rounded-lg border border-line bg-ink/60 p-3 text-xs text-muted">
          Esta ferramenta ainda aguarda auditoria automática do tool-sommelier.
        </p>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="font-mono text-[11px] text-muted">{label}</dt>
            <dd className="truncate font-medium text-fg" title={value}>
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {s && s.verdictReasons.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-line/70 pt-3">
          <ul className="space-y-1.5 text-xs leading-relaxed text-fg/90">
            {s.verdictReasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2">
                <Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1 font-mono text-[11px] text-muted">
            Avaliado em {formatDate(s.evaluatedAt)}
          </p>
        </div>
      )}
    </section>
  );
};

const ToolPage = ({ slug }: { slug: string }) => {
  const tool = catalog.tools.find((t) => t.slug === slug);
  if (!tool) {
    return (
      <div className="flex flex-col items-start gap-4 pt-10">
        <h1 className="text-2xl font-semibold text-fg">Ferramenta não encontrada</h1>
        <p className="text-muted">Ela pode ter sido removida ou ainda estar em moderação.</p>
        <a href="#/" className="inline-flex items-center gap-1.5 text-accent hover:underline">
          <Icon name="arrowLeft" /> Voltar ao catálogo
        </a>
      </div>
    );
  }

  const s = tool.sommelier;
  const summary = tool.description || s?.intro || s?.description;
  const warnings = [
    ...(s?.health.hypeFlags ?? []),
    ...(s?.archived ? ["repositório arquivado"] : []),
    ...(s?.health.abandoned ? ["sem atividade recente"] : []),
  ];

  const primaryCatId = tool.categories[0];
  const primaryCatLabel =
    (primaryCatId ? findEntry(taxonomy.categories, primaryCatId)?.label : undefined) ?? tool.category;

  const primaryHref = safeHref(s?.homepage || tool.link);
  const repoHref = safeHref(s?.repoUrl);
  const showRepoBtn = Boolean(repoHref && repoHref !== primaryHref);
  const issueHref = safeHref(tool.issueUrl);

  const scorePrefix = tool.votes.score >= 0 ? `+${tool.votes.score}` : `${tool.votes.score}`;
  const voteWord = Math.abs(tool.votes.score) === 1 ? "voto" : "votos";
  const commentWord = tool.commentCount === 1 ? "comentário" : "comentários";

  return (
    <article className="flex flex-col gap-8 pt-6">
      <nav aria-label="Navegação estrutural" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <a
            href="#/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 font-mono font-medium text-accent transition hover:border-accent"
          >
            <Icon name="arrowLeft" className="size-3.5" />
            Catálogo
          </a>
          {primaryCatLabel && (
            <>
              <span aria-hidden className="text-muted/50">/</span>
              <span className="text-muted">{primaryCatLabel}</span>
            </>
          )}
          <span aria-hidden className="text-muted/50">/</span>
          <span className="font-mono text-fg">{tool.slug}</span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel/70 px-3 py-1 font-mono text-xs text-muted">
          Issue #{tool.number} · Atualizado em {formatDate(tool.updatedAt)}
        </span>
      </nav>

      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-3xl font-bold tracking-tight text-fg sm:text-4xl">{tool.name}</h1>
          <VerdictBadge level={s?.verdict} />
          <RadarBadge ring={tool.radar.ring} />
        </div>

        {summary && <p className="max-w-3xl text-base leading-relaxed text-muted sm:text-lg">{summary}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {tool.categories.map((id) => {
              const c = findEntry(taxonomy.categories, id);
              return c ? (
                <Chip key={id} color={c.color}>
                  {c.label}
                </Chip>
              ) : null;
            })}
            {tool.ecosystems.map((id) => {
              const e = findEntry(taxonomy.ecosystems, id);
              return e ? (
                <Chip key={id} color={e.color}>
                  {e.label}
                </Chip>
              ) : null;
            })}
            {tool.tags.map((tag) => {
              const highlighted = HIGHLIGHT_TAGS.has(tag);
              return (
                <span
                  key={tag}
                  className={
                    highlighted
                      ? "inline-flex items-center rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 font-mono text-xs text-accent"
                      : "inline-flex items-center rounded-full border border-line bg-panel/60 px-2.5 py-1 font-mono text-xs text-muted"
                  }
                >
                  #{tag}
                </span>
              );
            })}
          </div>

          <AuthorCredit author={tool.author} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {primaryHref && (
              <a
                href={primaryHref}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-ink transition hover:bg-accent/90"
              >
                Site oficial
                <Icon name="external" className="size-3.5" />
                <span className="sr-only">(abre em nova aba)</span>
              </a>
            )}
            {showRepoBtn && repoHref && (
              <a
                href={repoHref}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel/80 px-3.5 py-2 text-sm font-medium text-fg transition hover:border-accent"
              >
                <Icon name="github" className="size-4" />
                Repositório
                <span className="sr-only">(abre em nova aba)</span>
              </a>
            )}
            <a
              href={graphHref(tool.slug)}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel/80 px-3.5 py-2 text-sm font-medium text-fg transition hover:border-accent"
            >
              <Icon name="network" className="size-4 text-accent" />
              Ver no Grafo
            </a>
          </div>

          {issueHref && (
            <a
              href={issueHref}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 font-mono text-xs font-medium text-emerald-300 transition hover:border-emerald-400/60 hover:bg-emerald-500/20 sm:text-sm"
            >
              <Icon name="thumbUp" className="size-4" />
              <span>
                {scorePrefix} {voteWord} · Votar na issue
              </span>
              <Icon name="external" className="size-3.5 opacity-80" />
              <span className="sr-only">(abre em nova aba)</span>
            </a>
          )}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          {warnings.length > 0 && (
            <div
              role="note"
              className="flex items-start gap-3 rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-4 text-sm text-yellow-200"
            >
              <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-yellow-400" />
              <div>
                <strong className="font-semibold">Atenção:</strong> {warnings.join(" · ")}
              </div>
            </div>
          )}

          {tool.usage && (
            <section className="flex flex-col gap-3">
              <SectionHeading title="Por que recomendam" />
              <blockquote className="rounded-xl border border-line border-l-4 border-l-accent bg-panel/60 p-5 text-base leading-relaxed whitespace-pre-line text-fg">
                {tool.usage}
              </blockquote>
            </section>
          )}

          {s?.gettingStarted && s.gettingStarted.steps.length > 0 && (
            <QuickstartBlock section={s.gettingStarted.section} steps={s.gettingStarted.steps} />
          )}

          <section className="flex flex-col gap-3">
            <SectionHeading
              title={`Discussão da Comunidade · Utterances (Issue #${tool.number})`}
              right={
                issueHref ? (
                  <a
                    href={issueHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
                  >
                    {tool.commentCount} {commentWord} no GitHub
                    <Icon name="external" className="size-3" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                ) : null
              }
            />
            <div className="rounded-xl border border-line bg-panel/40 p-4">
              <Comments repo={catalog.repo} issueNumber={tool.number} />
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
          <SommelierAuditCard tool={tool} />

          {s && s.features.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl border border-line bg-panel/80 p-5">
              <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted">
                Principais recursos
              </h2>
              <ul className="space-y-2.5 text-sm leading-relaxed text-fg">
                {s.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tool.alternativeLinks.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl border border-line bg-panel/80 p-5">
              <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted">
                Alternativas no catálogo
              </h2>
              <ul className="flex flex-col gap-2">
                {tool.alternativeLinks.map((alt) => {
                  const altTool = alt.slug ? catalog.tools.find((t) => t.slug === alt.slug) : undefined;
                  if (altTool) {
                    const verdictMeta = VERDICT_META[altTool.sommelier?.verdict ?? "none"];
                    const altScore = altTool.sommelier?.health.score;
                    return (
                      <li key={alt.name}>
                        <a
                          href={toolHref(altTool.slug)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-line bg-ink/60 px-3 py-2 text-sm transition hover:border-accent/60 hover:bg-panel-2/70"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Dot color={verdictMeta.color} />
                            <span className="truncate font-mono font-medium text-fg">{alt.name}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-muted">
                            <span className="hidden sm:inline">{verdictMeta.label}</span>
                            {altScore != null && <span>· Saúde {altScore}/100</span>}
                            <Icon name="arrowRight" className="size-3.5 text-accent" />
                          </span>
                        </a>
                      </li>
                    );
                  }
                  return (
                    <li
                      key={alt.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line/60 bg-ink/30 px-3 py-2 text-sm text-muted"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Dot color={VERDICT_META.none.color} />
                        <span className="truncate font-mono">{alt.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] opacity-75">não cadastrada</span>
                    </li>
                  );
                })}
              </ul>
              <a
                href={graphHref(tool.slug)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-accent hover:underline"
              >
                Ver conexões no Grafo
                <Icon name="arrowRight" className="size-3" />
              </a>
            </section>
          )}
        </aside>
      </div>
    </article>
  );
};

export default ToolPage;
