import { useEffect, useRef } from "react";

interface CommentsProps {
  repo: string;
  issueNumber: number;
}

/**
 * Discussão da ferramenta via utterances, presa à própria issue de submissão (`issue-number`),
 * como no stremio-addons-list: comentar aqui ou na issue é a mesma conversa.
 */
const Comments = ({ repo, issueNumber }: CommentsProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const script = document.createElement("script");
    script.src = "https://utteranc.es/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("repo", repo);
    script.setAttribute("issue-number", String(issueNumber));
    script.setAttribute("theme", "github-dark");
    container.replaceChildren(script);
    return () => container.replaceChildren();
  }, [repo, issueNumber]);

  return <div ref={ref} aria-label="Comentários da ferramenta" />;
};

export default Comments;
