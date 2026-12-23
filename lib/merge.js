// Unione delle guide doppie: piu' articoli sullo stesso soggetto (stesso
// subjectKey) diventano UNA guida completa. Eseguita solo fuori da Vercel
// (scripts/merge-duplicates.mjs e manutenzione quotidiana del cron).
//
// - resta l'articolo piu' letto, con il suo indirizzo e la sua foto;
// - il testo nuovo nasce SOLO dai testi originali: dosi, percentuali e prezzi che
//   non compaiono negli originali lo fanno scartare;
// - gli altri indirizzi rimandano alla guida unica (lib/redirects.js);
// - gli originali, compreso quello tenuto, vanno in posts_archive: si puo'
//   sempre tornare indietro;
// - se il testo non supera i controlli, il gruppo resta com'e'.
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from './firebaseAdmin';
import { cleanGeneratedContent } from './cleanContent';
import { callGemini } from './gemini';
import { fetchGaData, isGa4Configured } from './ga4';
import { REDIRECTS } from './redirects';
import { displayTitle, subjectKey, subjectName } from './subject';
import { STYLE_RULES } from './prompts';

export const ARCHIVE = 'posts_archive';

const textOf = (html = '') => String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Gruppi di guide sullo stesso soggetto, col piu' letto per primo. Le schede dei
// medicinali non si uniscono mai: dosaggi e formulazioni diversi sono voci diverse.
export function duplicateGroups(posts, views = {}) {
  const by = new Map();
  posts.forEach((p) => {
    if (!p.slug || !p.title || !p.content || p.type === 'drug' || p.category === 'Farmaco') return;
    const key = subjectKey(p.title);
    if (key) by.set(key, [...(by.get(key) || []), p]);
  });
  return [...by.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([subject, list]) => {
      const sorted = [...list].sort((a, b) => (views[b.slug] || 0) - (views[a.slug] || 0) || textOf(b.content).length - textOf(a.content).length);
      return { subject, title: mergedTitle(sorted), keep: sorted[0], drop: sorted.slice(1) };
    });
}

export function mergedTitle(list) {
  const titles = list.map((p) => displayTitle(p.title));
  if (new Set(titles.map((t) => t.toLowerCase())).size === 1) return titles[0];
  // Il nome usato dai titoli, non un sinonimo: "Ipertensione", non "Pressione alta".
  const raw = subjectName(titles.find((t) => subjectName(t).toLowerCase() === subjectKey(t)) || titles[0]);
  const name = raw.charAt(0).toUpperCase() + raw.slice(1);
  if (list[0].category === 'Benessere') return `${name}: benefici, rischi e consigli`;
  return `${name}: ${titles.some((t) => /cost/i.test(t)) ? 'sintomi, cure e costi' : 'cause, sintomi e cure'}`;
}

const UNIT = '(?:mg|mcg|µg|g|kg|ml|cl|l|ui|kcal|cm|mm|mmhg|euro|eur|€|%)(?![a-zà-ù])';
const MEASURE_RE = new RegExp(`(\\d[\\d.,]*)(?:\\s*(?:-|–|—|/|a|e|o|ai|ad|ed)\\s*(\\d[\\d.,]*))?\\s*${UNIT}|€\\s*(\\d[\\d.,]*)`, 'gi');
const plain = (n) => String(n).replace(/[.,]+$/, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.');

// Quantita' (dosi, prezzi, percentuali) del testo unito che nessun originale contiene.
export function inventedNumbers(merged, sources) {
  const known = new Set((sources.map(textOf).join(' ').match(/\d[\d.,]*/g) || []).map(plain));
  const out = new Set();
  for (const m of textOf(merged).matchAll(MEASURE_RE)) {
    [m[1], m[2], m[3]].filter(Boolean).map(plain).forEach((n) => !known.has(n) && out.add(n));
  }
  return [...out];
}

// La guida unita non deve perdere contenuti rispetto all'originale piu' lungo.
const minLength = (sources) => Math.max(3000, Math.min(Math.max(...sources.map((s) => textOf(s).length)) * 0.85, 9000));

// null se va bene, altrimenti il motivo dello scarto.
export function mergeProblem(raw, sources) {
  const html = cleanGeneratedContent(raw);
  const text = textOf(html);
  const min = minLength(sources);
  if (text.length < min) return `troppo corto (${text.length} caratteri, minimo ${Math.round(min)})`;
  if ((html.match(/<h2[\s>]/gi) || []).length < 4) return 'poche sezioni';
  if (!/(>|[.!?»"')])$/.test(html.trim())) return 'testo interrotto';
  const invented = inventedNumbers(html, sources);
  if (invented.length) return `quantità assenti dagli originali: ${invented.slice(0, 6).join(', ')}`;
  return null;
}

export function buildMergePrompt(title, sources, rejected) {
  // ~6,5 caratteri a parola, con un margine: i modelli tendono a stare sotto.
  const words = Math.ceil((minLength(sources) * 1.35) / 6.5 / 50) * 50;
  return `Unisci questi ${sources.length} articoli di un portale di salute italiano, che trattano lo stesso argomento, in UNA sola guida completa intitolata "${title}".
${STYLE_RULES}
Regole per l'unione (hanno la precedenza sulle altre):
- Usa SOLO informazioni presenti nei testi qui sotto. Non aggiungere fatti, farmaci, dosi, percentuali, prezzi o tempi che non ci sono.
- Conserva tutte le informazioni utili e distinte; ogni concetto va detto una volta sola.
- Se i testi si contraddicono, tieni la versione più prudente per il lettore; se riguarda dosi o cure, rimanda al medico.
- Se nei testi ci sono i costi, dedica loro una sezione, con le stesse cifre.
- Non citare gli articoli di partenza e non scrivere che è un'unione.
Formato: solo HTML con <h2>, <h3>, <p>, <ul><li>. Inizia subito con <h2>In breve</h2> seguito da <ul> con 3-4 <li> di una frase. Poi le sezioni, ciascuna con un <h2> chiaro. L'ultima è <h2>Domande frequenti</h2> con 4-5 <h3>domanda</h3><p>risposta breve</p>.
Lunghezza: ALMENO ${words} parole. Sviluppa ogni sezione con tutti i dettagli presenti nei testi, senza riassumere.
${rejected ? `\nATTENZIONE: una bozza precedente è stata scartata per questo motivo: ${rejected}. Non ripetere l'errore.\n` : ''}
${sources.map((s, i) => `--- TESTO ${i + 1} ---\n${s}`).join('\n\n')}`;
}

// Visite per articolo (tutte le lingue) negli ultimi mesi; {} se GA4 non risponde.
export async function viewsBySlug() {
  if (!isGa4Configured()) return {};
  const { pageDaily } = await fetchGaData({ lookbackDays: 365 });
  const out = {};
  pageDaily.forEach((r) => {
    const slug = String(r.path).split(/[?#]/)[0].split('/').filter(Boolean).pop();
    if (slug) out[slug] = (out[slug] || 0) + r.views;
  });
  return out;
}

export async function loadGroups() {
  const snap = await getAdminDb().collection('posts').get();
  const posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (!duplicateGroups(posts).length) return { views: {}, groups: [] };
  // Senza le visite non si sa quale indirizzo tenere: meglio fermarsi che
  // sacrificare la pagina piu' letta.
  const views = await viewsBySlug();
  return { views, groups: duplicateGroups(posts, views) };
}

async function saveMerge({ keep, drop, title, subject }, content) {
  const db = getAdminDb();
  // Rimandi piu' vecchi verso un articolo che ora sparisce: si aggiornano, cosi'
  // non si formano catene.
  const older = await Promise.all(drop.map((p) => db.collection(REDIRECTS).where('to', '==', p.slug).get()));
  const batch = db.batch();
  const archived = { archived_at: FieldValue.serverTimestamp(), merged_into: keep.slug };
  [keep, ...drop].forEach(({ id, ...data }) => {
    // L'originale vero non si sovrascrive mai con una versione gia' unita.
    const ref = db.collection(ARCHIVE).doc(id === keep.id && data.merged_from ? `${id}_${Date.now()}` : id);
    batch.set(ref, { ...data, ...archived });
  });
  const donor = keep.photo?.id ? null : drop.find((p) => p.photo?.id);
  batch.update(db.collection('posts').doc(keep.id), {
    title,
    title_lower: title.toLowerCase(),
    content,
    subject,
    merged_from: FieldValue.arrayUnion(...drop.map((p) => p.slug)),
    updated_at: FieldValue.serverTimestamp(),
    ...(donor ? { photo: donor.photo, image_url: donor.image_url || null } : {}),
  });
  drop.forEach((p) => {
    batch.set(db.collection(REDIRECTS).doc(p.slug), { to: keep.slug, at: FieldValue.serverTimestamp() });
    batch.delete(db.collection('posts').doc(p.id));
  });
  older.forEach((s) => s.docs.forEach((d) => batch.update(d.ref, { to: keep.slug })));
  await batch.commit();
}

async function mergeOne(group, deadlineMs) {
  const sources = [group.keep, ...group.drop].map((p) => cleanGeneratedContent(p.content));
  let problem = 'nessuna risposta';
  let raw = null;
  const end = Date.now() + deadlineMs;
  for (let i = 0; i < 3 && !raw && end - Date.now() > 20000; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    raw = await callGemini(buildMergePrompt(group.title, sources, i > 0 && problem !== 'nessuna risposta' ? problem : ''), {
      timeoutMs: 200000,
      deadlineMs: end - Date.now(),
      // eslint-disable-next-line no-loop-func
      accept: (t) => {
        problem = mergeProblem(t, sources);
        return !problem;
      },
    });
  }
  const info = { subject: group.subject, title: group.title, slug: group.keep.slug, from: group.drop.map((p) => p.slug) };
  if (!raw) return { ...info, merged: false, reason: problem };
  await saveMerge(group, cleanGeneratedContent(raw));
  return { ...info, merged: true };
}

// Unisce fino a `limit` gruppi, `parallel` alla volta. Un gruppo che non riesce
// non ferma gli altri e verra' ritentato.
export async function mergeDuplicates({ limit = 1, parallel = 1, deadlineMs = 200000 } = {}) {
  const { groups } = await loadGroups();
  const todo = groups.slice(0, limit);
  const results = [];
  const worker = async () => {
    while (todo.length) {
      const g = todo.shift();
      // eslint-disable-next-line no-await-in-loop
      results.push(await mergeOne(g, deadlineMs).catch((err) => ({ subject: g.subject, merged: false, reason: err.message })));
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
  const merged = results.filter((r) => r.merged);
  return { merged, failed: results.filter((r) => !r.merged), remaining: groups.length - merged.length, slugs: merged.flatMap((r) => [r.slug, ...r.from]) };
}
