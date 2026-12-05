// Integração com o tool-sommelier (https://github.com/ApenasGabs/tool-sommelier).
// O sommelier é carregado do build local apontado por SOMMELIER_PATH (o workflow faz checkout + build).
// Nenhum profile é passado de propósito: o "fit" poderia expor nomes de projetos privados.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { prose } from "./text.mjs";
import { warn } from "./log.mjs";

const MAX_FEATURES = 6;
const MAX_STEPS = 6;
const MAX_REASONS = 4;

export const loadSommelier = async (dir = process.env.SOMMELIER_PATH) => {
  if (!dir) return null;
  try {
    return await import(pathToFileURL(path.resolve(dir, "dist/index.js")).href);
  } catch (err) {
    warn(`tool-sommelier indisponível em ${dir}: ${err.message}`);
    return null;
  }
};

/** Reduz um ToolEvaluation ao que o site precisa (dados públicos do repositório avaliado). */
export const toEnrichment = (evaluation, evaluatedAt) => {
  const tool = evaluation?.tools?.[0];
  if (!tool) return null;
  const { repo, explanation, health, verdict } = tool;
  const digest = explanation?.digest;
  return {
    evaluatedAt,
    via: tool.via,
    confidence: tool.confidence,
    repoUrl: repo.url,
    fullName: repo.fullName,
    description: repo.description,
    homepage: repo.homepage,
    language: repo.language,
    topics: repo.topics ?? [],
    stars: repo.stars,
    license: repo.license,
    pushedAt: repo.pushedAt,
    archived: repo.archived,
    intro: prose(digest?.intro),
    features: (digest?.features ?? []).filter(prose).slice(0, MAX_FEATURES),
    gettingStarted: digest?.gettingStarted
      ? { section: digest.gettingStarted.section, steps: digest.gettingStarted.steps.slice(0, MAX_STEPS) }
      : null,
    health: { score: health.score, hypeFlags: health.hypeFlags, abandoned: health.abandoned },
    verdict: verdict.level,
    verdictReasons: verdict.reasons.slice(0, MAX_REASONS),
  };
};

export const evaluateLink = async (sommelier, link, now = new Date()) => {
  const result = await sommelier.evaluateUrl(link, { media: false });
  return { result, enrichment: toEnrichment(result, now.toISOString()) };
};
