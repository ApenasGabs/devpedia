# ◆ devpedia

Enciclopédia colaborativa de ferramentas e plataformas para o dia a dia de quem desenvolve.
Cada ferramenta é **uma issue** deste repositório: entra por um formulário, é avaliada pelo
[🍷 tool-sommelier](https://github.com/ApenasGabs/tool-sommelier), categorizada automaticamente e ganha uma
página com **discussão própria via [utterances](https://utteranc.es)**.

🌐 **Site:** https://devpedia-pi.vercel.app

## Como funciona

```mermaid
flowchart LR
  A[Issue Form<br/>Sugerir ferramenta] -->|opened/edited| B[🍷 sommelier comenta<br/>saúde, hype, categorias]
  B --> C{Moderação<br/>label aprovado}
  C -->|sim| D[build-catalog<br/>GraphQL → taxonomia → grafo]
  D --> E[src/data/catalog.json]
  E -->|commit do bot| F[Vercel publica]
  G[👍/👎 e comentários na issue] -->|cron diário| D
```

1. **Sugira** pelo formulário [🧰 Sugerir ferramenta](https://github.com/ApenasGabs/devpedia/issues/new?template=sugerir-ferramenta.yml).
2. O workflow comenta na issue a avaliação do **tool-sommelier** (o que é, saúde do repositório, sinais de hype)
   e a **classificação automática** sugerida.
3. A moderação aplica a label **`aprovado`** (e, se quiser, uma label de radar).
4. O catálogo é regenerado e a ferramenta aparece no site. **👍/👎 na issue são os votos** e
   **os comentários da issue são a discussão da página** (utterances com `issue-number`).

Inspirado no modelo do [stremio-addons-list](https://github.com/stremio-community/stremio-addons-list).

## Labels

| Label | Efeito |
|---|---|
| `ferramenta` | Aplicada pelo formulário. Só issues com ela são lidas. |
| `aprovado` | Publica a ferramenta no site. |
| `radar:adotar` · `radar:testar` · `radar:avaliar` · `radar:evitar` | Define o anel no Radar. Sem label, o veredito do sommelier + votos sugerem a posição. |

Fechar a issue remove a ferramenta do catálogo.

## Visões do site

- **Catálogo:** busca sem acento e filtros combinados por categoria, ecossistema e tag.
- **Grafo:** ferramentas ↔ categorias ↔ ecossistemas, com arestas tracejadas entre alternativas. Tem versão em texto para leitores de tela.
- **Radar:** Adotar / Testar / Avaliar / Evitar.
- **Página da ferramenta:** resumo, recursos e "como começar" extraídos do README, saúde, alternativas e discussão.

## Taxonomia

[`taxonomy/taxonomy.json`](taxonomy/taxonomy.json) é a fonte única de **categorias**, **ecossistemas**, **tags** e **anéis do radar**.
Categorias e ecossistemas são detectados por regex (sem IA) na descrição, topics e intro do README; a categoria escolhida no
formulário vem sempre primeiro. Ao mudar categorias ou tags, atualize também o dropdown/checkboxes de
[`.github/ISSUE_TEMPLATE/sugerir-ferramenta.yml`](.github/ISSUE_TEMPLATE/sugerir-ferramenta.yml) (um teste garante que estão iguais).

## Desenvolvimento

```bash
yarn install --production=false
yarn dev          # site em http://localhost:5173
yarn test         # vitest (parser, classificador, grafo, filtros, layout)
yarn lint && yarn build
```

Gerar o catálogo localmente a partir das issues reais:

```bash
git clone https://github.com/ApenasGabs/tool-sommelier ../tool-sommelier
(cd ../tool-sommelier && npm ci && npm run build)
GITHUB_TOKEN=$(gh auth token) SOMMELIER_PATH=../tool-sommelier yarn catalog
```

Sem `SOMMELIER_PATH` o catálogo é gerado mesmo assim, apenas sem o enriquecimento (mantém a última avaliação conhecida).

| Arquivo | Papel |
|---|---|
| `scripts/build-catalog.mjs` | Lê issues via GraphQL, enriquece, classifica e grava `src/data/catalog.json` |
| `scripts/sommelier-comment.mjs` | Comenta/atualiza a avaliação na issue |
| `scripts/lib/*.mjs` | Funções puras: parser do formulário, classificador, grafo, adaptador do sommelier |
| `.github/workflows/catalog.yml` | Dispara em eventos de issue, diariamente às 08:15 UTC e manualmente |

## Pré-requisitos do repositório

- App **[utterances](https://github.com/apps/utterances)** instalado neste repositório (necessário para os comentários nas páginas).
- *Settings → Actions → General → Workflow permissions* permitindo escrita (o bot commita `catalog.json`).
- Projeto da Vercel apontando para `main` (cada commit do catálogo gera um deploy).

## Privacidade e segurança

- O workflow usa apenas o `GITHUB_TOKEN` do Actions, que só enxerga este repositório: links para repositórios privados não são lidos.
- O sommelier roda **sem perfil**, então nenhuma informação de "fit" com projetos pessoais é gerada ou publicada.
- O corpo das issues é tratado como entrada não confiável: só URLs `http(s)` são aceitas e nada é interpolado em shell.
