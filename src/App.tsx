import CatalogView from "./components/CatalogView";
import GraphView from "./components/GraphView";
import Header from "./components/Header";
import RadarView from "./components/RadarView";
import ToolPage from "./components/ToolPage";
import { REPO_URL, catalog } from "./lib/catalog";
import { useHashRoute, type Route } from "./lib/useHashRoute";
import { formatDate } from "./lib/format";

const View = ({ route }: { route: Route }) => {
  switch (route.view) {
    case "grafo":
      return <GraphView focusSlug={route.focus} />;
    case "radar":
      return <RadarView />;
    case "ferramenta":
      return <ToolPage slug={route.slug} />;
    default:
      return <CatalogView />;
  }
};

const App = () => {
  const route = useHashRoute();
  return (
    <div className="flex min-h-screen flex-col pb-14 md:pb-0">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-ink">
        Pular para o conteúdo
      </a>
      <Header route={route} />
      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16">
        <View route={route} />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-6 font-mono text-xs text-muted">
          <span>
            catálogo gerado em {formatDate(catalog.generatedAt)} · avaliações por{" "}
            <a href="https://github.com/ApenasGabs/tool-sommelier" target="_blank" rel="noreferrer" className="hover:text-fg">
              tool-sommelier
            </a>
          </span>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-fg">
            código-fonte
          </a>
        </div>
      </footer>
    </div>
  );
};

export default App;
