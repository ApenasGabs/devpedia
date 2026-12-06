import type { ReactNode } from "react";
import { catalog, findEntry, safeHref, taxonomy } from "../lib/catalog";
import { toolHref } from "../lib/useHashRoute";
import type { Tool } from "../types";
import Comments from "./Comments";
import Icon from "./Icon";
import { formatDate, formatNumber } from "../lib/format";
import { Chip, VerdictBadge } from "./ui";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-3">
    <h2 className="font-mono text-sm uppercase tracking-wider text-muted">{title}</h2>
    {children}
  </section>
);

const ExternalLink = ({ href, children, icon = "external" }: { href: string | null | undefined; children: ReactNode; icon?: "external" | "thumbUp" }) => {
  const safe = safeHref(href);
  if (!safe) return null;
  return (
    <a href={safe} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-sm text-fg hover:border-accent">
      {children}
      <Icon name={icon} />
      <span className="sr-only">(abre em nova aba)</span>
    </a>
  );
};

const Facts = ({ tool }: { tool: Tool }) => {
  const s = tool.sommelier;
  const facts: [string, ReactNode][] = [
    [
      "Votos",
      <span className="inline-flex items-center gap-2">
        <span className="inline-flex items-center gap-1"><Icon name="arrowUp" />{tool.votes.score}</span>
        <span className="inline-flex items-center gap-1 text-muted" title="Positivos"><Icon name="thumbUp" /><span className="sr-only">positivos</span>{tool.votes.ups}</span>
        <span className="inline-flex items-center gap-1 text-muted" title="Negativos"><Icon name="thumbDown" /><span className="sr-only">negativos</span>{tool.votes.downs}</span>
      </span>,
    ],
    ["Radar", findEntry(taxonomy.radar, tool.radar.ring)?.label ?? tool.radar.ring],
  ];
  if (s) {
    facts.push(
      ["Saúde", `${s.health.score}/100`],
      ["Estrelas", formatNumber(s.stars)],
      ["Linguagem", s.language ?? "—"],
      ["Licença", s.license ?? "sem licença"],
      ["Último push", formatDate(s.pushedAt)],
    );
  }
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-line bg-panel/40 p-4 text-sm">
      {facts.map(([k, v]) => (
        <div key={k}>
          <dt className="font-mono text-xs text-muted">{k}</dt>
          <dd className="text-fg">{v}</dd>
        </div>
      ))}
    </dl>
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
  const warnings = [...(s?.health.hypeFlags ?? []), ...(s?.archived ? ["repositório arquivado"] : []), ...(s?.health.abandoned ? ["sem atividade recente"] : [])];

  return (
    <article className="flex flex-col gap-10 pt-6">
      <a href="#/" className="inline-flex items-center gap-1.5 font-mono text-sm text-muted hover:text-fg">
        <Icon name="arrowLeft" /> catálogo
      </a>
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-4xl font-semibold text-fg">{tool.name}</h1>
          <VerdictBadge level={s?.verdict} />
        </div>
        {summary && <p className="max-w-3xl text-lg text-muted">{summary}</p>}
        <div className="flex flex-wrap gap-1.5">
          {tool.categories.map((id) => {
            const c = findEntry(taxonomy.categories, id);
            return c ? <Chip key={id} color={c.color}>{c.label}</Chip> : null;
          })}
          {tool.ecosystems.map((id) => {
            const e = findEntry(taxonomy.ecosystems, id);
            return e ? <Chip key={id} color={e.color}>{e.label}</Chip> : null;
          })}
          {tool.tags.map((tag) => (
            <Chip key={tag}>#{tag}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ExternalLink href={tool.link}>Link principal</ExternalLink>
          {s && s.repoUrl !== tool.link && <ExternalLink href={s.repoUrl}>Repositório</ExternalLink>}
          <ExternalLink href={s?.homepage}>Site</ExternalLink>
          <ExternalLink href={tool.issueUrl} icon="thumbUp">Votar na issue</ExternalLink>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-10">
          {warnings.length > 0 && (
            <div role="note" className="rounded-xl border border-yellow-500/40 bg-yellow-500/5 p-4 text-sm text-yellow-200">
              <strong className="font-medium">Atenção:</strong> {warnings.join(" · ")}
            </div>
          )}
          {tool.usage && (
            <Section title="Por que recomendam">
              <blockquote className="border-l-2 border-accent pl-4 text-fg whitespace-pre-line">{tool.usage}</blockquote>
            </Section>
          )}
          {s && s.features.length > 0 && (
            <Section title="Principais recursos">
              <ul className="list-disc space-y-1 pl-5 text-fg marker:text-accent">
                {s.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </Section>
          )}
          {s?.gettingStarted && (
            <Section title={`Como começar · ${s.gettingStarted.section}`}>
              <pre className="overflow-x-auto rounded-xl border border-line bg-panel p-4 font-mono text-sm text-fg">
                {s.gettingStarted.steps.join("\n")}
              </pre>
            </Section>
          )}
          <Section title="Discussão">
            <p className="text-sm text-muted">
              Os comentários abaixo são os da{" "}
              <a href={safeHref(tool.issueUrl)} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                issue #{tool.number}
              </a>{" "}
              no GitHub.
            </p>
            <Comments repo={catalog.repo} issueNumber={tool.number} />
          </Section>
        </div>

        <aside className="flex flex-col gap-6">
          <Facts tool={tool} />
          {s && s.verdictReasons.length > 0 && (
            <Section title="Avaliação do tool-sommelier">
              <ul className="space-y-1 text-sm text-fg">
                {s.verdictReasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
              <p className="font-mono text-xs text-muted">avaliado em {formatDate(s.evaluatedAt)}</p>
            </Section>
          )}
          {tool.alternativeLinks.length > 0 && (
            <Section title="Alternativas">
              <ul className="flex flex-wrap gap-2 text-sm">
                {tool.alternativeLinks.map((alt) => (
                  <li key={alt.name}>
                    {alt.slug ? (
                      <a href={toolHref(alt.slug)} className="rounded-md border border-accent/50 px-2 py-1 text-fg hover:bg-accent/10">
                        {alt.name}
                      </a>
                    ) : (
                      <span className="rounded-md border border-line px-2 py-1 text-muted" title="Ainda não está no catálogo">
                        {alt.name}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </aside>
      </div>
    </article>
  );
};

export default ToolPage;
