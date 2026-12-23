// Consigli "Per te" (puro): pesa temi e categorie delle letture e dei preferiti
// e propone articoli non ancora letti, alternando i temi.
export function recommend(catalog, { recent = [], favorites = [] } = {}, limit = 12) {
  const bySlug = new Map(catalog.map((c) => [c.slug, c]));
  const themes = {};
  const seen = new Set();
  const add = (slug, w) => {
    seen.add(slug);
    const c = bySlug.get(slug);
    if (c) themes[c.theme] = (themes[c.theme] || 0) + w;
  };
  recent.forEach((r, i) => add(r.slug, (0.5 + (r.progress || 0)) * (i < 5 ? 1.5 : 1)));
  favorites.forEach((f) => add(f.slug, 2.5));

  // Ogni articolo gia' scelto dello stesso tema vale meno: niente liste monotone.
  const taken = {};
  const pool = catalog.filter((c) => !seen.has(c.slug));
  const out = [];
  while (out.length < limit && pool.length) {
    let best = 0;
    let bestScore = -1;
    pool.forEach((c, i) => {
      const score = (themes[c.theme] || 0) / (1 + (taken[c.theme] || 0)) + 0.3 * (1 - i / pool.length);
      if (score > bestScore) {
        best = i;
        bestScore = score;
      }
    });
    const [pick] = pool.splice(best, 1);
    taken[pick.theme] = (taken[pick.theme] || 0) + 1;
    out.push(pick);
  }
  return out;
}
