import { findEntry, taxonomy } from "../lib/catalog";
import { formatNumber } from "../lib/format";
import { toolHref } from "../lib/useHashRoute";
import type { Tool } from "../types";
import Icon from "./Icon";
import { AuthorBadge, Chip, HealthBar, RadarBadge, VerdictBadge } from "./ui";

const HIGHLIGHT_TAGS = ["open-source", "self-hosted", "mcp-server", "roda-local", "docker", "agente-ia"];

const pickHighlightTags = (tags: string[]) => {
  const preferred = HIGHLIGHT_TAGS.filter((t) => tags.includes(t));
  const rest = tags.filter((t) => !HIGHLIGHT_TAGS.includes(t));
  return [...preferred, ...rest].slice(0, 3);
};

interface ToolCardProps {
  tool: Tool;
  viewMode?: "grid" | "list";
}

const ToolCard = ({ tool, viewMode = "grid" }: ToolCardProps) => {
  const summary = tool.description || tool.sommelier?.intro || tool.sommelier?.description || "Sem descrição ainda.";
  const highlightedTags = pickHighlightTags(tool.tags);
  const categories = tool.categories.slice(0, viewMode === "list" ? 2 : 3);

  if (viewMode === "list") {
    return (
      <article className="group relative flex flex-col gap-3 rounded-xl border border-line bg-panel/80 p-4 motion-safe:transition hover:border-accent/60 hover:bg-panel-2/70 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-mono text-base font-semibold text-fg">
              <a
                href={toolHref(tool.slug)}
                className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
              >
                {tool.name}
              </a>
            </h3>
            <VerdictBadge level={tool.sommelier?.verdict} />
            <RadarBadge ring={tool.radar.ring} />
            <HealthBar score={tool.sommelier?.health.score} />
            {tool.sommelier?.language && (
              <span className="font-mono text-[11px] text-muted">{tool.sommelier.language}</span>
            )}
          </div>
          <p className="line-clamp-2 text-sm text-muted">{summary}</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {categories.map((id) => {
              const cat = findEntry(taxonomy.categories, id);
              return cat ? (
                <Chip key={id} color={cat.color}>
                  {cat.label}
                </Chip>
              ) : null;
            })}
            {highlightedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-md border border-line/80 bg-ink/60 px-2 py-0.5 font-mono text-[11px] text-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line/60 pt-2.5 font-mono text-xs text-muted sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1" title="Votos positivos menos negativos na issue">
              <Icon name="arrowUp" />
              <span className="sr-only">Votos:</span> {tool.votes.score}
            </span>
            <span className="inline-flex items-center gap-1" title="Comentários">
              <Icon name="message" />
              <span className="sr-only">Comentários:</span> {tool.commentCount}
            </span>
            {tool.sommelier && (
              <span className="inline-flex items-center gap-1" title="Estrelas no GitHub">
                <Icon name="star" />
                <span className="sr-only">Estrelas:</span> {formatNumber(tool.sommelier.stars)}
              </span>
            )}
          </div>
          <AuthorBadge author={tool.author} />
        </div>
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col gap-3 rounded-xl border border-line bg-panel/80 p-4 motion-safe:transition hover:border-accent/60 hover:bg-panel-2/70">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 font-mono text-base font-semibold text-fg">
          <a
            href={toolHref(tool.slug)}
            className="break-words after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
          >
            {tool.name}
          </a>
        </h3>
        <VerdictBadge level={tool.sommelier?.verdict} />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <RadarBadge ring={tool.radar.ring} />
        <HealthBar score={tool.sommelier?.health.score} />
        {tool.sommelier?.language && (
          <span className="font-mono text-[11px] text-muted">{tool.sommelier.language}</span>
        )}
      </div>

      <p className="line-clamp-3 text-sm leading-relaxed text-muted">{summary}</p>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((id) => {
          const cat = findEntry(taxonomy.categories, id);
          return cat ? (
            <Chip key={id} color={cat.color}>
              {cat.label}
            </Chip>
          ) : null;
        })}
        {highlightedTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center rounded-md border border-line/80 bg-ink/60 px-2 py-0.5 font-mono text-[11px] text-muted"
          >
            {tag}
          </span>
        ))}
      </div>

      <footer className="mt-auto flex items-center justify-between gap-3 border-t border-line/60 pt-3 font-mono text-xs text-muted">
        <div className="min-w-0">
          <AuthorBadge author={tool.author} />
        </div>
        <div className="flex shrink-0 items-center gap-3.5">
          <span className="inline-flex items-center gap-1" title="Votos positivos menos negativos na issue">
            <Icon name="arrowUp" />
            <span className="sr-only">Votos:</span> {tool.votes.score}
          </span>
          <span className="inline-flex items-center gap-1" title="Comentários">
            <Icon name="message" />
            <span className="sr-only">Comentários:</span> {tool.commentCount}
          </span>
          {tool.sommelier && (
            <span className="inline-flex items-center gap-1" title="Estrelas no GitHub">
              <Icon name="star" />
              <span className="sr-only">Estrelas:</span> {formatNumber(tool.sommelier.stars)}
            </span>
          )}
        </div>
      </footer>
    </article>
  );
};

export default ToolCard;
