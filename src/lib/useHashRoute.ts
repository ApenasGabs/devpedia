import { useEffect, useState } from "react";

export type Route =
  | { view: "catalogo" }
  | { view: "grafo" }
  | { view: "radar" }
  | { view: "ferramenta"; slug: string };

export const parseHash = (hash: string): Route => {
  const [path = ""] = hash.replace(/^#\/?/, "").split("?");
  const [view = "", slug = ""] = path.split("/");
  if (view === "grafo" || view === "radar") return { view };
  if (view === "ferramenta" && slug) return { view, slug: decodeURIComponent(slug) };
  return { view: "catalogo" };
};

export const toolHref = (slug: string) => `#/ferramenta/${encodeURIComponent(slug)}`;

export const graphHref = (focusSlug?: string) => (focusSlug ? `#/grafo?focus=${encodeURIComponent(focusSlug)}` : "#/grafo");

export const useHashRoute = (): Route => {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
};
