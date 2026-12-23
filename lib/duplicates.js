// "Ne abbiamo gia' parlato?" Controllo fatto PRIMA di scrivere un articolo.
// freeTopics (lib/articleGenerator.js) scarta lo stesso soggetto con un'altra
// formula; qui si riconoscono anche le stesse domande dette con parole diverse
// ("Sinusite: quanto dura" / "In quanto tempo passa la sinusite").
import { callGemini } from './gemini';

const STOP = new Set(['come', 'cosa', 'quando', 'quanto', 'perche', 'quale', 'quali', 'sono', 'della', 'delle', 'dello', 'degli', 'dalla', 'nella', 'alla', 'sulla', 'senza', 'dopo', 'prima', 'guida', 'completa', 'cause', 'sintomi', 'rimedi', 'cure', 'costi', 'costa', 'benefici', 'rischi', 'consigli', 'naturali', 'migliori', 'salute', 'fare', 'fanno', 'bene', 'curare', 'operare', 'funziona', 'funzionano', 'meglio']);

// Radici delle parole importanti: "denti"/"dentale" e singolari/plurali si toccano.
const stems = (s) =>
  new Set(
    String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !STOP.has(w))
      .map((w) => w.slice(0, Math.max(4, Math.min(7, w.length - 1))))
  );

// Titoli gia' pubblicati che condividono almeno una parola importante, dal piu' vicino.
export function closestTitles(topic, titles, max = 15) {
  const a = stems(topic);
  if (!a.size) return [];
  return [...titles]
    .map((title) => {
      const b = stems(title);
      const shared = [...a].filter((w) => b.has(w)).length;
      return { title, shared, score: shared / (a.size + b.size - shared || 1) };
    })
    .filter((x) => x.shared > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, max);
}

// Il titolo gia' pubblicato che risponde alla stessa domanda, oppure null.
export async function alreadyCovered(topic, titles, ask = callGemini) {
  const close = closestTitles(topic, titles);
  if (!close.length) return null;
  const raw = await ask(
    `Portale di salute italiano. Nuovo articolo proposto: "${topic}".
Articoli già pubblicati:
${close.map((c, i) => `${i + 1}. ${c.title}`).join('\n')}
Uno di questi risponde già alla STESSA domanda del lettore, tanto che il nuovo articolo sarebbe un doppione? Un aspetto davvero diverso dello stesso tema (es. il costo di un intervento contro i suoi tempi di recupero) non è un doppione; una guida generale sullo stesso disturbo o alimento sì.
Rispondi SOLO con JSON: {"doppione": numero dell'articolo oppure 0}`,
    { json: true, tier: 'fast', timeoutMs: 20000, deadlineMs: 40000, accept: (t) => /"doppione"\s*:\s*"?\d+/.test(t) }
  );
  // Senza risposta decide la somiglianza delle parole: meglio cambiare argomento.
  if (!raw) return close[0].score >= 0.5 ? close[0].title : null;
  return close[Number(raw.match(/"doppione"\s*:\s*"?(\d+)/)[1]) - 1]?.title || null;
}
