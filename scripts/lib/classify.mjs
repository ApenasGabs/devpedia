// Aplica a taxonomia compartilhada (taxonomy/taxonomy.json) de forma determinística.

import { stripNavLines } from "./text.mjs";

const MAX_AUTO_CATEGORIES = 3;

const compile = (rules) => rules.map((r) => ({ ...r, regex: new RegExp(r.rx, "i") }));

export const createClassifier = (taxonomy) => {
  const categories = compile(taxonomy.categories);
  const ecosystems = compile(taxonomy.ecosystems);
  const radarIds = new Set(taxonomy.radar.map((r) => r.id));
  const categoryByLabel = new Map(categories.map((c) => [c.label.toLowerCase(), c.id]));

  /**
   * @param tool resultado de parseIssue
   * @param enrichment { description, topics, language, intro, features } (pode ser null)
   */
  const classify = (tool, enrichment) => {
    const e = enrichment ?? {};
    const topics = e.topics ?? [];
    const text = stripNavLines(
      [tool.description, e.description, topics.join(" "), e.intro, ...(e.features ?? [])].filter(Boolean).join("\n"),
    );

    const chosen = categoryByLabel.get((tool.category ?? "").toLowerCase());
    const auto = categories
      .filter((c) => c.id !== chosen && c.regex.test(text))
      .slice(0, MAX_AUTO_CATEGORIES)
      .map((c) => c.id);

    const ecos = ecosystems
      .filter((eco) => (e.language && eco.languages?.includes(e.language)) || eco.regex.test(text))
      .map((eco) => eco.id);

    return {
      categories: chosen ? [chosen, ...auto] : auto,
      ecosystems: ecos,
    };
  };

  /** Label `radar:<id>` da moderação vence; senão o veredito do sommelier sugere. */
  const resolveRadar = (tool, verdictLevel) => {
    if (tool.radarLabel && radarIds.has(tool.radarLabel)) return { ring: tool.radarLabel, source: "moderação" };
    if (verdictLevel === "red") return { ring: "evitar", source: "sommelier" };
    if (verdictLevel === "green" && tool.votes.score > 0) return { ring: "testar", source: "sommelier + votos" };
    return { ring: "avaliar", source: "padrão" };
  };

  return { classify, resolveRadar };
};
