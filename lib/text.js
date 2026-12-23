// Prima frase vera del testo (saltando i titoli), per elenchi e ricerca.
export function excerptOf(html = '', max = 150) {
  const text = String(html).replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/[*#`]+/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text;
}
