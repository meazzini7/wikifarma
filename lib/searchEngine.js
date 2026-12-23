// Motore di ricerca nel browser (puro, nessuna rete). L'indice arriva una volta
// sola da /api/search-index, poi ogni tasto premuto e' istantaneo e gratis.
//
// Prima si cercava solo l'INIZIO del titolo su Firestore: "denti" non trovava
// "Sbiancamento denti" e un errore di battitura non trovava nulla.
export const norm = (s = '') =>
  String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const STOP = new Set(['di', 'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una', 'e', 'o', 'a', 'da', 'in', 'con', 'su', 'per', 'del', 'della', 'dei', 'al', 'alla', 'che', 'come', 'mi', 'ho', 'l', 'd']);

// Radice semplice per l'italiano: "dente/denti", "mestruale/mestruali".
const stem = (w) => (w.length > 4 ? w.replace(/[aeiou]+$/, '') : w);

// Distanza di Levenshtein con uscita anticipata oltre `max`.
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// rows: [[slug, titolo, categoria, estratto], ...]
export function buildIndex(rows = []) {
  return rows.map(([slug, title, category, excerpt]) => {
    const t = norm(title);
    return { slug, title, category, t, words: t.split(' '), body: norm(excerpt || '') };
  });
}

function scoreWord(q, doc) {
  const s = stem(q);
  let best = 0;
  for (const w of doc.words) {
    if (w === q) return 10;
    if (w.startsWith(q)) best = Math.max(best, 8);
    else if (s.length >= 3 && w.startsWith(s)) best = Math.max(best, 7);
    else if (q.length >= 4 && w.includes(q)) best = Math.max(best, 4);
    else if (q.length >= 5 && w.length >= 4 && editDistance(q, w.slice(0, q.length + 1), q.length >= 8 ? 2 : 1) <= (q.length >= 8 ? 2 : 1)) best = Math.max(best, 5);
  }
  if (best) return best;
  if (doc.body && s.length >= 4 && ` ${doc.body}`.includes(` ${s}`)) return 2;
  return 0;
}

export function search(index, rawQuery, limit = 8) {
  const q = norm(rawQuery);
  if (q.length < 2) return [];
  const all = q.split(' ');
  const words = all.filter((w) => !STOP.has(w));
  const terms = words.length ? words : all;
  const hits = [];
  for (const doc of index) {
    let score = 0;
    let matched = 0;
    for (const w of terms) {
      const s = scoreWord(w, doc);
      if (s) matched += 1;
      score += s;
    }
    if (!matched) continue;
    // Tutte le parole trovate valgono molto piu' di una sola.
    score *= matched / terms.length;
    if (matched < terms.length && score < 4) continue;
    if (doc.t === q) score += 30;
    else if (doc.t.startsWith(q)) score += 12;
    else if (doc.t.includes(q)) score += 6;
    hits.push({ doc, score: score - doc.t.length / 200 });
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ doc }) => ({ slug: doc.slug, title: doc.title, category: doc.category }));
}
