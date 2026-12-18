#!/usr/bin/env node
// Comenta (ou atualiza o comentário) na issue com a avaliação do tool-sommelier.
// Uso: GITHUB_TOKEN=... ISSUE_NUMBER=12 SOMMELIER_PATH=../tool-sommelier node scripts/sommelier-comment.mjs

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createClassifier } from "./lib/classify.mjs";
import { createGitHub, parseRepo } from "./lib/github.mjs";
import { parseIssue } from "./lib/parseIssue.mjs";
import { evaluateLink, loadSommelier } from "./lib/sommelier.mjs";
import { fail, info, warn } from "./lib/log.mjs";

const MARKER = "<!-- devpedia:sommelier -->";
const taxonomy = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../taxonomy/taxonomy.json", import.meta.url)), "utf8"));

const labelsOf = (ids, list) => ids.map((id) => list.find((x) => x.id === id)?.label ?? id);

export const buildComment = ({ tool, rendered, classification }) => {
  if (!tool) {
    return [
      MARKER,
      "### 🧰 Quase lá!",
      "Não consegui ler o **nome** (título da issue) ou o **Link principal** (precisa ser uma URL `https://`).",
      "Edite a issue corrigindo esses campos; este comentário será atualizado automaticamente.",
    ].join("\n\n");
  }
  const lines = [MARKER, "### 🍷 Avaliação do tool-sommelier", rendered ?? "_O sommelier não conseguiu avaliar este link._"];
  if (classification) {
    const cats = labelsOf(classification.categories, taxonomy.categories);
    const ecos = labelsOf(classification.ecosystems, taxonomy.ecosystems);
    const tags = classification.tags ?? [];
    lines.push(
      "#### 🏷️ Classificação automática",
      `- **Categorias:** ${cats.length ? cats.join(", ") : "—"}`,
      `- **Ecossistemas:** ${ecos.length ? ecos.join(", ") : "—"}`,
      `- **Tags:** ${tags.length ? tags.join(", ") : "—"}`,
    );
  }
  lines.push(
    "---",
    "_Moderação: aplique `aprovado` para publicar e, opcionalmente, `radar:adotar` · `radar:testar` · `radar:avaliar` · `radar:evitar`._",
  );
  return lines.join("\n\n");
};

const main = async () => {
  const number = Number(process.env.ISSUE_NUMBER);
  if (!Number.isInteger(number) || number <= 0) throw new Error("ISSUE_NUMBER inválido");

  const repo = parseRepo();
  const github = createGitHub();
  const issue = await github.rest(`/repos/${repo.full}/issues/${number}`);
  const tool = parseIssue({ ...issue, labels: { nodes: issue.labels }, url: issue.html_url, reactionGroups: [] });

  let rendered = null;
  let classification = null;
  if (tool) {
    const sommelier = await loadSommelier();
    let enrichment = null;
    if (sommelier) {
      try {
        const evaluation = await evaluateLink(sommelier, tool.link);
        enrichment = evaluation.enrichment;
        rendered = sommelier.renderText(evaluation.result, "pt-BR", { showVerdict: true });
      } catch (err) {
        warn(`sommelier falhou: ${err.message}`);
      }
    }
    classification = createClassifier(taxonomy).classify(tool, enrichment);
  }

  const body = buildComment({ tool, rendered, classification });
  const comments = await github.rest(`/repos/${repo.full}/issues/${number}/comments?per_page=100`);
  const existing = comments.find((c) => c.user?.type === "Bot" && c.body?.includes(MARKER));
  const init = { method: existing ? "PATCH" : "POST", body: JSON.stringify({ body }) };
  await github.rest(existing ? `/repos/${repo.full}/issues/comments/${existing.id}` : `/repos/${repo.full}/issues/${number}/comments`, init);
  info(`💬 comentário ${existing ? "atualizado" : "criado"} na issue #${number}`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    fail(err);
    process.exit(1);
  });
}
