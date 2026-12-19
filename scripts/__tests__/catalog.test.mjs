import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createClassifier } from "../lib/classify.mjs";
import { buildGraph, resolveAlternatives } from "../lib/graph.mjs";
import { parseIssue, safeUrl, splitSections } from "../lib/parseIssue.mjs";
import { toEnrichment } from "../lib/sommelier.mjs";
import { buildComment } from "../sommelier-comment.mjs";

const read = (rel) => fs.readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const taxonomy = JSON.parse(read("../../taxonomy/taxonomy.json"));

const body = (overrides = {}) => {
  const f = {
    link: "https://github.com/drizzle-team/drizzle-orm",
    descricao: "ORM TypeScript leve com queries tipadas.",
    categoria: "Banco de dados & ORM",
    tags: "- [X] open-source\n- [ ] pago\n- [x] biblioteca",
    alternativas: "Prisma, TypeORM",
    uso: "_No response_",
    ...overrides,
  };
  return [
    "### Link principal", "", f.link, "",
    "### O que é", "", f.descricao, "",
    "### Categoria principal", "", f.categoria, "",
    "### Tags", "", f.tags, "",
    "### Alternativas ou parecidas", "", f.alternativas, "",
    "### Como você usa ou por que recomenda", "", f.uso,
  ].join("\n");
};

const issue = (overrides = {}) => ({
  number: 7,
  title: "Drizzle ORM",
  body: body(),
  url: "https://github.com/ApenasGabs/devpedia/issues/7",
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-02T00:00:00Z",
  labels: { nodes: [{ name: "ferramenta" }, { name: "aprovado" }] },
  comments: { totalCount: 3 },
  reactionGroups: [
    { content: "THUMBS_UP", users: { totalCount: 5 } },
    { content: "THUMBS_DOWN", users: { totalCount: 1 } },
  ],
  ...overrides,
});

describe("parseIssue", () => {
  it("extrai os campos do Issue Form", () => {
    const tool = parseIssue(issue());
    expect(tool).toMatchObject({
      number: 7,
      slug: "drizzle-orm",
      name: "Drizzle ORM",
      link: "https://github.com/drizzle-team/drizzle-orm",
      category: "Banco de dados & ORM",
      tags: ["open-source", "biblioteca"],
      alternatives: ["Prisma", "TypeORM"],
      usage: "",
      approved: true,
      radarLabel: null,
      votes: { ups: 5, downs: 1, score: 4 },
      commentCount: 3,
    });
  });

  it("lê a label de radar", () => {
    const tool = parseIssue(issue({ labels: { nodes: [{ name: "aprovado" }, { name: "radar:adotar" }] } }));
    expect(tool.radarLabel).toBe("adotar");
  });

  it("extrai author com URLs validadas e aceita ausência de autor", () => {
    const withAuthor = parseIssue(
      issue({
        author: {
          login: "ApenasGabs",
          avatarUrl: "https://avatars.githubusercontent.com/u/52265978",
          url: "https://github.com/ApenasGabs",
        },
      }),
    );
    expect(withAuthor.author).toEqual({
      login: "ApenasGabs",
      avatarUrl: "https://avatars.githubusercontent.com/u/52265978",
      url: "https://github.com/ApenasGabs",
    });

    const unsafeAuthor = parseIssue(
      issue({ author: { login: "evil", avatarUrl: "javascript:alert(1)", url: "data:text/html,x" } }),
    );
    expect(unsafeAuthor.author).toEqual({ login: "evil", avatarUrl: null, url: null });

    expect(parseIssue(issue()).author).toBeNull();
  });

  it("prioriza Sugerido por @usuario-do-github sobre issue.author e faz fallback quando inválido", () => {
    const botAuthor = {
      login: "tool-sommelier[bot]",
      avatarUrl: "https://avatars.githubusercontent.com/in/123",
      url: "https://github.com/apps/tool-sommelier",
    };

    const withSuggested = parseIssue(
      issue({
        author: botAuthor,
        body: `${body()}\n\n### Sugerido por\n\n@octo-cat`,
      }),
    );
    expect(withSuggested.author).toEqual({
      login: "octo-cat",
      avatarUrl: "https://github.com/octo-cat.png",
      url: "https://github.com/octo-cat",
    });

    const withUrl = parseIssue(
      issue({
        author: botAuthor,
        body: `${body()}\n\n### Sugerido por\n\nhttps://github.com/ApenasGabs`,
      }),
    );
    expect(withUrl.author?.login).toBe("ApenasGabs");

    const withInvalid = parseIssue(
      issue({
        author: botAuthor,
        body: `${body()}\n\n### Sugerido por\n\n../evil--user`,
      }),
    );
    expect(withInvalid.author).toEqual(botAuthor);

    const withNoResponse = parseIssue(
      issue({
        author: botAuthor,
        body: `${body()}\n\n### Sugerido por\n\n_No response_`,
      }),
    );
    expect(withNoResponse.author).toEqual(botAuthor);
  });

  it("rejeita link que não é http(s) e título padrão do template", () => {
    expect(parseIssue(issue({ body: body({ link: "javascript:alert(1)" }) }))).toBeNull();
    expect(parseIssue(issue({ title: "Nome da ferramenta" }))).toBeNull();
    expect(parseIssue(issue({ body: "" }))).toBeNull();
  });

  it("aceita CRLF e ignora seções desconhecidas", () => {
    const sections = splitSections("### Link principal\r\n\r\nhttps://x.dev\r\n### Outra\r\nfoo");
    expect(sections).toEqual({ "Link principal": "https://x.dev", Outra: "foo" });
  });

  it("safeUrl só aceita http e https", () => {
    expect(safeUrl("https://a.dev/x")).toBe("https://a.dev/x");
    expect(safeUrl("data:text/html,oi")).toBeNull();
    expect(safeUrl("not a url")).toBeNull();
  });
});

describe("classifier", () => {
  const { classify, resolveRadar } = createClassifier(taxonomy);

  it("coloca a categoria escolhida primeiro e detecta outras pelo texto", () => {
    const tool = parseIssue(issue());
    const result = classify(tool, {
      description: "Headless TypeScript ORM",
      topics: ["sql", "postgresql", "serverless"],
      language: "TypeScript",
      intro: "Runs on Kubernetes, ships a Docker image",
      features: [],
    });
    expect(result.categories[0]).toBe("database");
    expect(result.categories).toContain("devops");
    expect(result.ecosystems).toEqual(expect.arrayContaining(["javascript", "docker"]));
  });

  it("ignora barras de navegação e termos genéricos do README (regressão)", () => {
    const tool = parseIssue(issue({ body: body({ descricao: "_No response_", categoria: "Testes & Qualidade" }) }));
    const result = classify(tool, {
      description: "Next generation testing framework powered by Vite.",
      topics: ["test", "loggy-terminal"],
      intro: "Docs | Discord | X | Blog Post\nbuild and deploy your app",
      features: [],
    });
    expect(result.categories).toEqual(["testing"]);
  });

  it("funciona sem enriquecimento", () => {
    const tool = parseIssue(issue({ body: body({ descricao: "_No response_", categoria: "Inexistente", tags: "" }) }));
    expect(classify(tool, null)).toEqual({ categories: [], ecosystems: [], tags: [] });
  });

  it("classifica MCP server open-source self-hosted e mescla tags sem duplicatas", () => {
    const tool = parseIssue(
      issue({
        title: "FastMCP Server",
        body: body({
          link: "https://github.com/example/fastmcp-server",
          descricao: "MCP server self-hosted para agentes de IA.",
          categoria: "MCP & Servidores de Agentes",
          tags: "- [X] open-source",
        }),
      }),
    );
    const result = classify(tool, {
      description: "Model Context Protocol tool server running via Docker Compose",
      topics: ["mcp-server", "self-hosted", "ai-agents"],
      language: "Python",
      license: "Apache-2.0",
      intro: "Deploy with Docker or FastMCP.",
      features: ["Agente IA integration"],
    });
    expect(result.categories[0]).toBe("mcp");
    expect(result.categories).toEqual(expect.arrayContaining(["mcp", "selfhost", "ai"]));
    expect(result.ecosystems).toEqual(expect.arrayContaining(["python", "docker"]));
    expect(result.tags).toEqual(expect.arrayContaining(["open-source", "mcp-server", "self-hosted", "docker", "agente-ia"]));
    expect(result.tags.filter((t) => t === "open-source")).toHaveLength(1);
  });

  it("detecta open-source por licença OSI e ignora proprietário/NOASSERTION", () => {
    const base = parseIssue(issue({ body: body({ descricao: "Ferramenta", categoria: "Produtividade & DX", tags: "" }) }));
    expect(classify(base, { license: "MIT", topics: [] }).tags).toContain("open-source");
    expect(classify(base, { license: "GPL-3.0", topics: [] }).tags).toContain("open-source");
    expect(classify(base, { license: "NOASSERTION", topics: [] }).tags).not.toContain("open-source");
    expect(classify(base, { license: null, topics: [] }).tags).not.toContain("open-source");
  });

  it("detecta roda-local (Ollama) e categoria design / curso-recurso", () => {
    const localTool = parseIssue(issue({ body: body({ descricao: "Roda modelos locais com Ollama e llama.cpp", categoria: "IA, LLMs & Agentes", tags: "" }) }));
    expect(classify(localTool, { topics: [] }).tags).toContain("roda-local");

    const designTool = parseIssue(issue({ body: body({ descricao: "Prototipação e wireframe open-source como Penpot", categoria: "Frontend & UI", tags: "" }) }));
    expect(classify(designTool, { topics: [] }).categories).toContain("design");

    const courseTool = parseIssue(issue({ body: body({ descricao: "Plataforma de treino de algoritmos e cursos", categoria: "Aprendizado, Cursos & Docs", tags: "" }) }));
    const courseRes = classify(courseTool, { topics: [] });
    expect(courseRes.categories).toContain("learning");
    expect(courseRes.tags).toContain("curso-recurso");
  });

  it("resolve radar: moderação > veredito > padrão", () => {
    const base = parseIssue(issue());
    expect(resolveRadar({ ...base, radarLabel: "adotar" }, "red").ring).toBe("adotar");
    expect(resolveRadar({ ...base, radarLabel: "inventado" }, "red").ring).toBe("evitar");
    expect(resolveRadar(base, "green").ring).toBe("testar");
    expect(resolveRadar(base, "yellow").ring).toBe("avaliar");
  });
});

describe("buildGraph", () => {
  it("liga ferramentas a categorias, ecossistemas e alternativas do catálogo", () => {
    const tools = resolveAlternatives([
      { slug: "drizzle-orm", name: "Drizzle ORM", categories: ["database"], ecosystems: ["javascript"], alternatives: ["Prisma", "Sequelize"], sommelier: { verdict: "green" } },
      { slug: "prisma", name: "Prisma", categories: ["database"], ecosystems: ["javascript"], alternatives: ["Drizzle ORM"], sommelier: null },
    ]);
    const graph = buildGraph(tools, taxonomy);
    const ids = graph.nodes.map((n) => n.id).sort();
    expect(ids).toEqual(["cat:database", "eco:javascript", "tool:drizzle-orm", "tool:prisma"]);
    expect(graph.edges.filter((e) => e.kind === "alternative")).toHaveLength(1);
    expect(graph.nodes.find((n) => n.id === "cat:database").degree).toBe(2);
    expect(tools[0].alternativeLinks).toEqual([
      { name: "Prisma", slug: "prisma" },
      { name: "Sequelize", slug: null },
    ]);
  });
});

describe("toEnrichment", () => {
  it("resume a avaliação sem dados de fit", () => {
    const evaluation = {
      tools: [{
        via: "github link",
        confidence: "high",
        repo: { url: "https://github.com/a/b", fullName: "a/b", description: "d", homepage: null, language: "Go", topics: ["cli"], stars: 10, license: "MIT", pushedAt: "2026-11-01", archived: false },
        explanation: { digest: { intro: "oi", features: ["1", "2", "3", "4", "5", "6", "7"], gettingStarted: null } },
        health: { score: 80, hypeFlags: [], abandoned: false, signals: [] },
        fit: { level: "high", matches: [{ project: "privado" }] },
        verdict: { level: "green", reasons: ["ativo"] },
      }],
    };
    const e = toEnrichment(evaluation, "2026-12-05T00:00:00Z");
    expect(e.features).toHaveLength(6);
    expect(e.verdict).toBe("green");
    expect(JSON.stringify(e)).not.toContain("privado");
    expect(toEnrichment({ tools: [] })).toBeNull();
  });

  it("descarta barras de navegação do README na intro e nas features", () => {
    const nav = { tools: [{ via: "x", confidence: "high", repo: { topics: [] }, explanation: { digest: { intro: "Docs | Discord | X | Blog", features: ["Docs | API | Blog", "Type-safe"], gettingStarted: null } }, health: { score: 1, hypeFlags: [], abandoned: false }, verdict: { level: "green", reasons: [] } }] };
    const e = toEnrichment(nav, "2026-12-05T00:00:00Z");
    expect(e.intro).toBeNull();
    expect(e.features).toEqual(["Type-safe"]);
  });
});

describe("sommelier-comment", () => {
  it("pede correção quando a issue é inválida", () => {
    expect(buildComment({ tool: null })).toContain("Quase lá");
  });
  it("inclui classificação legível", () => {
    const text = buildComment({ tool: {}, rendered: "ok", classification: { categories: ["database"], ecosystems: ["go"], tags: ["open-source", "cli"] } });
    expect(text).toContain("Banco de dados & ORM");
    expect(text).toContain("Go");
    expect(text).toContain("open-source, cli");
    expect(text).toContain("<!-- devpedia:sommelier -->");
  });
});

describe("issue template", () => {
  it("dropdown de categorias e tags batem com a taxonomia", () => {
    const template = read("../../.github/ISSUE_TEMPLATE/sugerir-ferramenta.yml");
    expect(taxonomy.categories).toHaveLength(16);
    for (const cat of taxonomy.categories) expect(template).toContain(`- ${cat.label}\n`);
    for (const tag of taxonomy.tags) expect(template).toContain(`- label: ${tag}\n`);
    const options = template.split("id: categoria")[1].split("validations")[0].match(/^\s+- .+$/gm);
    expect(options).toHaveLength(taxonomy.categories.length);
    const checkboxes = template.split("id: tags")[1].split("id: alternativas")[0].match(/^\s+- label: .+$/gm);
    expect(checkboxes).toHaveLength(taxonomy.tags.length);
    const grouped = [...taxonomy.tagGroups.access, ...taxonomy.tagGroups.format];
    expect(grouped).toEqual(taxonomy.tags);
  });
});
