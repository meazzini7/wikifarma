// Client Gemini (solo server).
//
// Scelta del modello: MAI "il primo della lista". Fino a dicembre 2026 si prendeva
// il primo modello con generateContent; quando Google ha ritirato gemini-2.5-flash
// il primo e' diventato un modello VOCALE (…-preview-tts) e la generazione degli
// articoli si e' fermata per settimane. Ora si accettano solo modelli di testo
// stabili (gemini-X.Y-flash / flash-lite / pro, senza tts/image/audio/live/preview),
// ordinati per versione, e se uno fallisce si prova il successivo.
// Si puo' forzare un modello con la variabile GEMINI_MODEL.
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const API = 'https://generativelanguage.googleapis.com/v1beta';
const MAX_MODELS = 4;
const LIST_TTL_MS = 6 * 3600 * 1000;

const STABLE_RE = /^gemini-(\d+(?:\.\d+)?)-(flash-lite|flash|pro)(?:-\d{3})?$/;
const ALIASES = ['gemini-flash-latest', 'gemini-flash-lite-latest'];

// Pura e testabile: dalla risposta di listModels ai modelli di testo da provare, in ordine.
//   tier 'quality' (articoli): flash piu' recente, poi flash-lite, poi pro
//   tier 'fast' (diagnosi, traduzioni): flash-lite piu' recente, poi flash
export function rankTextModels(models = [], tier = 'quality') {
  const families = tier === 'fast' ? ['flash-lite', 'flash', 'pro'] : ['flash', 'flash-lite', 'pro'];
  const names = models
    .filter((m) => m?.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => String(m.name || '').replace('models/', ''));
  const all = names
    .map((name) => ({ name, m: name.match(STABLE_RE) }))
    .filter((x) => x.m)
    .map(({ name, m }) => ({ name, version: Number(m[1]), family: m[2] }));
  // Le generazioni precedenti restano nell'elenco anche dopo il ritiro (404).
  const newest = Math.floor(Math.max(0, ...all.map((x) => x.version)));
  const stable = all.filter((x) => x.version >= newest);
  // Le due versioni piu' recenti di ogni famiglia: se la prima ha un problema o
  // la quota finita, c'e' sempre un'alternativa.
  const ranked = [];
  for (let depth = 0; depth < 2; depth += 1) {
    families.forEach((f) => {
      const versions = stable.filter((x) => x.family === f).sort((a, b) => b.version - a.version || a.name.length - b.name.length);
      if (versions[depth]) ranked.push(versions[depth].name);
    });
  }
  const aliases = (tier === 'fast' ? [...ALIASES].reverse() : ALIASES).filter((a) => names.includes(a));
  return [...new Set([...ranked, ...aliases])];
}

// Elenco in cache per la vita dell'istanza (con scadenza, cosi' un ritiro di
// modello non resta in memoria) e una sola richiesta anche con chiamate parallele.
let listPromise = null;
let listAt = 0;

function listModels() {
  if (listPromise && Date.now() - listAt < LIST_TTL_MS) return listPromise;
  listAt = Date.now();
  listPromise = fetch(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': GEMINI_KEY }, signal: AbortSignal.timeout(10000) })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`listModels HTTP ${res.status}`))))
    .then((data) => data.models || [])
    .catch((err) => {
      console.error('Gemini: elenco modelli non disponibile, uso gli alias:', err.message);
      listPromise = null;
      return [];
    });
  return listPromise;
}

async function modelsToTry(tier) {
  const forced = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : [];
  const ranked = rankTextModels(await listModels(), tier);
  const list = ranked.length ? ranked : tier === 'fast' ? [...ALIASES].reverse() : ALIASES;
  return [...new Set([...forced, ...list])].slice(0, MAX_MODELS);
}

export function isGeminiConfigured() {
  return Boolean(GEMINI_KEY);
}

// Ritorna il testo oppure null. Mai eccezioni: chi chiama gestisce solo null.
//   accept(text): controllo facoltativo; se ritorna false si prova il modello successivo.
export async function callGemini(prompt, { tier = 'quality', timeoutMs = 90000, deadlineMs = 170000, accept, json = false } = {}) {
  const deadline = Date.now() + deadlineMs;
  for (const model of await modelsToTry(tier)) {
    const left = deadline - Date.now();
    if (left < 3000) break;
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await fetch(`${API}/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
        signal: AbortSignal.timeout(Math.min(timeoutMs, left)),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          safetySettings: [{ category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }],
          ...(json ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
        }),
      });
      // eslint-disable-next-line no-await-in-loop
      const data = await res.json().catch(() => ({}));
      const candidate = data?.candidates?.[0];
      // I modelli con "ragionamento" possono restituire piu' parti: si uniscono
      // tutte quelle di testo, scartando i pensieri (thought: true).
      const text = (candidate?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('');
      const truncated = candidate?.finishReason === 'MAX_TOKENS';
      if (text && !truncated && (!accept || accept(text))) return text;
      console.error(
        `Gemini (${model}): risposta non utilizzabile. HTTP ${res.status}, finishReason ${candidate?.finishReason || 'n/d'}, ` +
          `${text.length} caratteri. ${data?.error ? String(data.error.message).slice(0, 300) : ''}`
      );
    } catch (err) {
      console.error(`Gemini (${model}): ${err.name === 'TimeoutError' ? 'tempo scaduto' : err.message}`);
    }
  }
  return null;
}
