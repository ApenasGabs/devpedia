// Converte uma issue criada pelo Issue Form "Sugerir ferramenta" em dados de catálogo.
// Puro (sem IO) para ser testável. Corpo de issue é entrada não confiável: só extraímos texto
// e validamos URLs, nunca interpretamos HTML.

const FIELD_BY_HEADING = {
  "Link principal": "link",
  "O que é": "description",
  "Categoria principal": "category",
  Tags: "tags",
  "Alternativas ou parecidas": "alternatives",
  "Como você usa ou por que recomenda": "usage",
  "Sugerido por": "suggestedBy",
};

const NO_RESPONSE = "_No response_";
const MAX_TEXT = 1200;
const RADAR_PREFIX = "radar:";

export const APPROVED_LABEL = "aprovado";
export const TOOL_LABEL = "ferramenta";

/** Aceita apenas http(s) absoluto; qualquer outra coisa (javascript:, data:, texto) vira null. */
export const safeUrl = (raw) => {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
};

/** Divide o corpo do Issue Form em { heading: valor bruto }. */
export const splitSections = (body) => {
  const sections = {};
  let current = null;
  for (const line of (body ?? "").split(/\r?\n/)) {
    const heading = line.match(/^###\s+(.+?)\s*$/);
    if (heading) {
      current = heading[1];
      sections[current] = [];
    } else if (current) {
      sections[current].push(line);
    }
  }
  return Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, v.join("\n").trim()]));
};

const clean = (value) => {
  const text = (value ?? "").trim();
  return text === NO_RESPONSE ? "" : text.slice(0, MAX_TEXT);
};

const parseCheckboxes = (value) =>
  (value ?? "")
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*-\s*\[[xX]\]\s*(.+?)\s*$/))
    .filter(Boolean)
    .map((m) => m[1]);

const parseList = (value) =>
  clean(value)
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 60)
    .slice(0, 10);

const countReactions = (groups, content) =>
  (groups ?? []).find((g) => g.content === content)?.users?.totalCount ?? 0;

const GITHUB_LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

const parseSuggestedBy = (value) => {
  const text = clean(value);
  if (!text) return null;
  const urlMatch = text.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-z\d-]+)\/?$/i);
  const raw = urlMatch
    ? urlMatch[1]
    : text.replace(/^sugerido\s+por\s+/i, "").replace(/^@/, "").trim();
  if (!GITHUB_LOGIN_RE.test(raw)) return null;
  return {
    login: raw,
    avatarUrl: `https://github.com/${raw}.png`,
    url: `https://github.com/${raw}`,
  };
};

const parseAuthor = (author) => {
  if (!author?.login || typeof author.login !== "string") return null;
  const login = author.login.trim().slice(0, 60);
  if (!login) return null;
  return {
    login,
    avatarUrl: safeUrl(author.avatarUrl),
    url: safeUrl(author.url),
  };
};

export const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/**
 * @param issue nó GraphQL: { number, title, body, url, createdAt, updatedAt, labels{nodes{name}}, comments{totalCount}, reactionGroups }
 * @returns ferramenta parseada ou null quando a issue não é uma submissão válida.
 */
export const parseIssue = (issue) => {
  const sections = splitSections(issue.body);
  const fields = {};
  for (const [heading, value] of Object.entries(sections)) {
    const key = FIELD_BY_HEADING[heading];
    if (key) fields[key] = value;
  }

  const name = clean(issue.title).slice(0, 80);
  const link = safeUrl(clean(fields.link));
  if (!name || name === "Nome da ferramenta" || !link) return null;

  const labels = (issue.labels?.nodes ?? []).map((l) => l.name);
  const radarLabel = labels.find((l) => l.startsWith(RADAR_PREFIX));
  const ups = countReactions(issue.reactionGroups, "THUMBS_UP");
  const downs = countReactions(issue.reactionGroups, "THUMBS_DOWN");

  return {
    number: issue.number,
    slug: slugify(name) || String(issue.number),
    name,
    link,
    description: clean(fields.description),
    category: clean(fields.category),
    tags: parseCheckboxes(fields.tags),
    alternatives: parseList(fields.alternatives),
    usage: clean(fields.usage),
    issueUrl: safeUrl(issue.url),
    author: parseSuggestedBy(fields.suggestedBy) ?? parseAuthor(issue.author),
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
    approved: labels.includes(APPROVED_LABEL),
    radarLabel: radarLabel ? radarLabel.slice(RADAR_PREFIX.length) : null,
    votes: { ups, downs, score: ups - downs },
    commentCount: issue.comments?.totalCount ?? 0,
  };
};
