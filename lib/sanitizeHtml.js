// Lascia solo i tag di formattazione semplici, SENZA attributi: niente script,
// link, immagini o gestori di eventi. Serve per le risposte dell'AI salvate nello
// storico (possono contenere testo scritto dall'utente).
const ALLOWED = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'h2', 'h3', 'h4']);

export function sanitizeHtml(html = '') {
  return String(html)
    .replace(/<(script|style|iframe|object|svg|math)\b[\s\S]*?(<\/\1\s*>|$)/gi, '')
    .replace(/<!--[\s\S]*?(-->|$)/g, '')
    .replace(/<\/?([a-z][a-z0-9]*)\b[^>]*(>|$)/gi, (m, tag) => {
      const t = tag.toLowerCase();
      return ALLOWED.has(t) ? `<${m[1] === '/' ? '/' : ''}${t}>` : '';
    })
    .replace(/<(?!\/?(?:p|br|strong|b|em|i|ul|ol|li|h[234])>)/gi, '&lt;');
}

export const escapeHtml = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
