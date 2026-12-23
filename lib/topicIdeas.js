// Argomenti proposti dall'AI quando le liste curate sono finite: senza questo
// ripiego i cron "riuscivano" senza pubblicare nulla (successo a novembre 2026
// con la lista farmaci).
import { callGemini } from './gemini';
import { freeTopics } from './articleGenerator';

const ASK = {
  Farmaco:
    'nomi di principi attivi o medicinali realmente autorizzati e in commercio in Italia, molto cercati dai pazienti (solo il nome, senza dosaggio né descrizione)',
  Benessere:
    'titoli di guide su benessere, alimentazione, esami del sangue, sonno e prevenzione: domande concrete che un lettore italiano cerca su Google',
  'Problemi Frequenti':
    'titoli di guide su problemi di salute comuni: costi, tempi, quando operare, confronto tra cure, quando rivolgersi al medico',
};

export function parseIdeas(raw, category) {
  try {
    const list = JSON.parse(String(raw).match(/\[[\s\S]*\]/)[0]);
    const [min, max] = category === 'Farmaco' ? [3, 40] : [15, 90];
    return list
      .map((t) => String(t || '').replace(/\(\s*guida[^)]*\)/gi, '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').trim())
      .filter((t) => t.length >= min && t.length <= max);
  } catch {
    return [];
  }
}

export async function proposeTopic(category, existing) {
  const sample = [...existing].slice(-250).join('; ');
  const raw = await callGemini(
    `Sei il direttore editoriale di un portale italiano di informazione sanitaria. Proponi 25 ${ASK[category]}.
Niente clickbait, niente promesse di guarigione, niente anno nel titolo. NON riproporre nulla di simile a questi già pubblicati: ${sample}
Rispondi SOLO con un array JSON di stringhe.`,
    { json: true, timeoutMs: 45000, deadlineMs: 60000 }
  );
  return freeTopics(parseIdeas(raw, category), existing)[0] || null;
}
