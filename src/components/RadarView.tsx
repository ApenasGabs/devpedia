import { catalog, sortTools, taxonomy } from "../lib/catalog";
import { toolHref } from "../lib/useHashRoute";
import { VERDICT_META } from "../lib/verdict";
import { Dot } from "./ui";

const RadarView = () => (
  <div className="flex flex-col gap-8 pt-6">
    <header>
      <h1 className="text-3xl font-semibold text-fg">Radar de tecnologia</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Onde cada ferramenta está para nós. A moderação define o anel com labels <code className="font-mono text-fg">radar:*</code>; sem
        label, o veredito do tool-sommelier e os votos sugerem uma posição.
      </p>
    </header>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {taxonomy.radar.map((ring) => {
        const tools = sortTools(catalog.tools.filter((t) => t.radar.ring === ring.id));
        return (
          <section key={ring.id} aria-labelledby={`anel-${ring.id}`} className="flex flex-col gap-3 rounded-xl border border-line bg-panel/40 p-4">
            <header>
              <h2 id={`anel-${ring.id}`} className="flex items-center gap-2 font-mono text-lg font-semibold" style={{ color: ring.color }}>
                <Dot color={ring.color} /> {ring.label}
                <span className="ml-auto text-sm font-normal text-muted">{tools.length}</span>
              </h2>
              <p className="mt-1 text-sm text-muted">{ring.description}</p>
            </header>
            {tools.length === 0 ? (
              <p className="text-sm italic text-muted">Nenhuma ferramenta aqui ainda.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {tools.map((t) => (
                  <li key={t.slug} className="flex items-start gap-2.5 rounded-lg border border-line/60 px-3 py-2">
                    <span className="mt-1.5">
                      <Dot color={VERDICT_META[t.sommelier?.verdict ?? "none"].color} />
                    </span>
                    <span className="flex flex-col">
                      <a href={toolHref(t.slug)} className="text-sm font-medium text-fg hover:text-accent">
                        {t.name}
                      </a>
                      <span className="font-mono text-[11px] text-muted">
                        <span className="sr-only">Veredito: {VERDICT_META[t.sommelier?.verdict ?? "none"].label}. </span>
                        posição por {t.radar.source}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  </div>
);

export default RadarView;
