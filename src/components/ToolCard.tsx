import { findEntry, taxonomy } from "../lib/catalog";
import { toolHref } from "../lib/useHashRoute";
import type { Tool } from "../types";
import { formatNumber } from "../lib/format";
import Icon from "./Icon";
import { Chip, VerdictBadge } from "./ui";

const ToolCard = ({ tool }: { tool: Tool }) => {
  const summary = tool.description || tool.sommelier?.intro || tool.sommelier?.description || "Sem descrição ainda.";
  return (
    <article className="group relative flex flex-col gap-3 rounded-xl border border-line bg-panel/60 p-4 motion-safe:transition hover:border-accent/60">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-mono text-base font-semibold text-fg">
          <a href={toolHref(tool.slug)} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent">
            {tool.name}
          </a>
        </h3>
        <VerdictBadge level={tool.sommelier?.verdict} />
      </div>
      <p className="line-clamp-3 text-sm text-muted">{summary}</p>
      <div className="flex flex-wrap gap-1.5">
        {tool.categories.slice(0, 3).map((id) => {
          const cat = findEntry(taxonomy.categories, id);
          return cat ? (
            <Chip key={id} color={cat.color}>
              {cat.label}
            </Chip>
          ) : null;
        })}
      </div>
      <footer className="mt-auto flex items-center gap-4 pt-1 font-mono text-xs text-muted">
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
      </footer>
    </article>
  );
};

export default ToolCard;
