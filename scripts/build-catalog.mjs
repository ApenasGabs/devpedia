#!/usr/bin/env node
// Gera src/data/catalog.json a partir das issues aprovadas do repositório.
// Uso: GITHUB_TOKEN=... SOMMELIER_PATH=../tool-sommelier node scripts/build-catalog.mjs

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createClassifier } from "./lib/classify.mjs";
import { buildGraph, resolveAlternatives } from "./lib/graph.mjs";
import { createGitHub, parseRepo } from "./lib/github.mjs";
import { parseIssue, TOOL_LABEL } from "./lib/parseIssue.mjs";
import { evaluateLink, loadSommelier } from "./lib/sommelier.mjs";
import { fail, info, warn } from "./lib/log.mjs";

const OUT_FILE = fileURLToPath(new URL("../src/data/catalog.json", import.meta.url));
const TAXONOMY_FILE = fileURLToPath(new URL("../taxonomy/taxonomy.json", import.meta.url));
const SOMMELIER_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const ISSUES_QUERY = `
query($owner: String!, $name: String!, $labels: [String!], $cursor: String) {
  repository(owner: $owner, name: $name) {
    issues(states: [OPEN], labels: $labels, first: 100, after: $cursor, orderBy: {field: CREATED_AT, direction: ASC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number title body url createdAt updatedAt
        author { login avatarUrl url }
        labels(first: 20) { nodes { name } }
        comments { totalCount }
        reactionGroups { content users { totalCount } }
      }
    }
  }
}`;

const fetchIssues = async (github, repo) => {
  const issues = [];
  let cursor = null;
  do {
    const data = await github.graphql(ISSUES_QUERY, { owner: repo.owner, name: repo.name, labels: [TOOL_LABEL], cursor });
    const page = data.repository.issues;
    issues.push(...page.nodes);
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);
  return issues;
};

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};

/** Reaproveita a avaliação anterior se o link não mudou e ela ainda está dentro do TTL. */
const cachedEnrichment = (previous, tool, now) => {
  const old = previous?.tools?.find((t) => t.number === tool.number);
  if (!old?.sommelier || old.link !== tool.link) return null;
  const age = now - new Date(old.sommelier.evaluatedAt).getTime();
  return age < SOMMELIER_TTL_MS ? old.sommelier : null;
};

const enrich = async (tools, previous, now) => {
  const sommelier = await loadSommelier();
  const out = [];
  for (const tool of tools) {
    let enrichment = cachedEnrichment(previous, tool, now.getTime());
    if (!enrichment && sommelier) {
      try {
        ({ enrichment } = await evaluateLink(sommelier, tool.link, now));
      } catch (err) {
        warn(`sommelier falhou para #${tool.number} (${tool.link}): ${err.message}`);
      }
    }
    // Sem sommelier disponível, mantém a última avaliação conhecida (mesmo vencida) em vez de apagar.
    enrichment ??= previous?.tools?.find((t) => t.number === tool.number && t.link === tool.link)?.sommelier ?? null;
    out.push({ ...tool, sommelier: enrichment });
  }
  return out;
};

const dedupeSlugs = (tools) => {
  const seen = new Set();
  return tools.map((t) => {
    const slug = seen.has(t.slug) ? `${t.slug}-${t.number}` : t.slug;
    seen.add(slug);
    return { ...t, slug };
  });
};

const main = async () => {
  const now = new Date();
  const repo = parseRepo();
  const github = createGitHub();
  const taxonomy = readJson(TAXONOMY_FILE);
  const previous = readJson(OUT_FILE);
  const { classify, resolveRadar } = createClassifier(taxonomy);

  const issues = await fetchIssues(github, repo);
  const parsed = issues.map(parseIssue).filter(Boolean);
  const approved = dedupeSlugs(parsed.filter((t) => t.approved));
  info(`📥 ${issues.length} issues "${TOOL_LABEL}" · ${parsed.length} válidas · ${approved.length} aprovadas`);

  const enriched = await enrich(approved, previous, now);
  const tools = resolveAlternatives(
    enriched.map((tool) => {
      const { approved: _approved, radarLabel: _radarLabel, ...rest } = tool;
      return {
        ...rest,
        ...classify(tool, tool.sommelier),
        radar: resolveRadar(tool, tool.sommelier?.verdict),
      };
    }),
  );

  const graph = buildGraph(tools, taxonomy);
  const content = {
    repo: repo.full,
    stats: {
      tools: tools.length,
      pending: parsed.length - approved.length,
      categories: graph.nodes.filter((n) => n.type === "category").length,
      edges: graph.edges.length,
    },
    tools,
    graph,
  };

  const unchanged = previous && JSON.stringify({ ...previous, generatedAt: undefined }) === JSON.stringify(content);
  if (unchanged) {
    info("✅ catálogo sem mudanças");
    return;
  }
  fs.mkdirSync(fileURLToPath(new URL("../src/data/", import.meta.url)), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${JSON.stringify({ generatedAt: now.toISOString(), ...content }, null, 2)}\n`);
  info(`✅ catálogo atualizado: ${tools.length} ferramentas, ${graph.edges.length} ligações`);
};

main().catch((err) => {
  fail(err);
  process.exit(1);
});
