// "Docs | Discord | X | Blog": barras de navegação de README não são descrição nem recurso
// e geram falsos positivos na classificação.
const NAV_LINE = /(?:\|[^|\n]*){2,}/;

export const isNavLine = (line) => NAV_LINE.test(line);

export const stripNavLines = (text) =>
  text
    .split("\n")
    .filter((line) => !isNavLine(line))
    .join("\n");

/** Retorna o texto se for prosa; null se vazio ou barra de navegação. */
export const prose = (text) => (text && !isNavLine(text) ? text : null);
