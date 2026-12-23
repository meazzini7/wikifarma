// Lavoro quotidiano del portale, senza Next.js: lo esegue GitHub Actions
// (scripts/run-cron.mjs), cosi' Gemini, Firestore, GA4 e Unsplash non consumano
// Active CPU Vercel. Le route app/api/cron/* chiamano la stessa funzione e fanno
// da RISERVA: se quel giorno l'articolo e' gia' uscito rispondono subito e basta.
//
// Regole: 1 articolo automatico al giorno in totale (publishedToday), e un
// giorno non puo' piu' finire "verde" senza pubblicare: se la categoria del
// giorno non ha argomenti liberi si chiedono all'AI, poi si passa alle altre.
import { refreshInsightsIfOld } from './insights';
import { purgeExpired } from './rateLimit';
import { assignPhotos, trackPending } from './unsplash';
import { isFirebaseAdminConfigured } from './firebaseAdmin';
import { isGeminiConfigured } from './gemini';
import { buildDrugPrompt, buildProblemsPrompt, buildWellnessPrompt } from './prompts';
import { DRUG_TOPICS, PROBLEMS_TOPICS, WELLNESS_TOPICS } from './cronTopics';
import { freeTopics, generateAndSaveArticle, getExistingTitlesLower, publishedToday } from './articleGenerator';
import { chooseContentTopic, chooseDrugTopic, dailyCategory, getGenerationPlan, refreshStrategyIfStale, translateNextPopular } from './strategy';
import { proposeTopic } from './topicIdeas';
import { alreadyCovered } from './duplicates';
import { mergeDuplicates } from './merge';

const CATEGORIES = {
  Farmaco: { type: 'drug', prompt: buildDrugPrompt, topics: DRUG_TOPICS },
  Benessere: { type: 'blog', prompt: buildWellnessPrompt, topics: WELLNESS_TOPICS },
  'Problemi Frequenti': { type: 'blog', prompt: buildProblemsPrompt, topics: PROBLEMS_TOPICS },
};

const random = (list) => list[Math.floor(Math.random() * list.length)] || null;

// { topic, mode } oppure null. Farmaci: in ordine di priorita'; guide: a caso.
export async function pickTopic(category, plan, existing) {
  const { topics } = CATEGORIES[category];
  const isDrug = category === 'Farmaco';
  const learned = isDrug ? chooseDrugTopic({ plan, existing }) : chooseContentTopic({ category, topics, plan, existing });
  if (learned) return { topic: learned, mode: 'exploit' };
  const free = freeTopics(topics, existing);
  const curated = isDrug ? free[0] : random(free);
  if (curated) return { topic: curated, mode: 'explore' };
  const idea = await proposeTopic(category, existing);
  return idea ? { topic: idea, mode: 'explore' } : null;
}

// Come pickTopic, ma scarta gli argomenti a cui il sito risponde gia' (anche con
// altre parole) e ne cerca un altro. I medicinali hanno nomi esatti: basta freeTopics.
export async function pickNewTopic(category, plan, existing, covered = alreadyCovered) {
  const taken = new Set(existing);
  for (let i = 0; i < 6; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const choice = await pickTopic(category, plan, taken);
    if (!choice || category === 'Farmaco') return choice;
    // eslint-disable-next-line no-await-in-loop
    const same = await covered(choice.topic, existing);
    if (!same) return choice;
    console.log(`cron: "${choice.topic}" scartato, c'e' gia' "${same}"`);
    taken.add(choice.topic.toLowerCase());
  }
  return null;
}

async function publishOne(deadlineMs) {
  const plan = await getGenerationPlan();
  const existing = await getExistingTitlesLower();
  const today = dailyCategory(plan);
  const order = [today, ...Object.keys(CATEGORIES).filter((c) => c !== today)];
  for (const category of order) {
    // eslint-disable-next-line no-await-in-loop
    const choice = await pickNewTopic(category, plan, existing);
    if (!choice) continue;
    const { type, prompt } = CATEGORIES[category];
    // eslint-disable-next-line no-await-in-loop
    const result = await generateAndSaveArticle({
      topic: choice.topic,
      category,
      type,
      promptBuilder: prompt,
      uniqueSuffix: Math.floor(1000 + Math.random() * 9000),
      brief: choice.mode === 'exploit' ? plan.brief : undefined,
      genMode: choice.mode,
      deadlineMs,
    });
    return { ...result, category };
  }
  return { error: 'Nessun argomento libero in nessuna categoria.' };
}

// Un lavoro accessorio non deve mai far fallire la giornata.
async function safely(name, fn) {
  try {
    return await fn();
  } catch (err) {
    console.error(`cron: ${name} non riuscito:`, err);
    return { error: err.message };
  }
}

// maintenance: dati GA4, strategia settimanale, traduzione e foto. Solo su
// GitHub Actions; le route Vercel la saltano per restare leggere.
export async function runDaily({ maintenance = true, deadlineMs = 480000 } = {}) {
  if (!isGeminiConfigured() || !isFirebaseAdminConfigured()) {
    return { status: 200, body: { skipped: true, configError: true, reason: 'GEMINI_API_KEY o Firebase Admin non configurati.' } };
  }
  let body;
  try {
    const already = await publishedToday();
    if (already) return { status: 200, body: { skipped: true, reason: `Articolo di oggi già pubblicato: "${already}".` } };
    body = await publishOne(deadlineMs);
  } catch (err) {
    console.error('cron: pubblicazione fallita:', err);
    body = { error: err.message || 'Errore sconosciuto.' };
  }
  if (body.error) console.error('cron: nessun articolo pubblicato:', body.error);

  if (maintenance) {
    body.maintenance = {
      // Una guida doppia al giorno, se ne ricompare qualcuna (es. creata a mano).
      merged: await safely('unione doppioni', () => mergeDuplicates({ limit: 1 })),
      strategy: await safely('strategia', refreshStrategyIfStale),
      insights: await safely('dati GA4', refreshInsightsIfOld),
      translation: await safely('traduzione', () => translateNextPopular('en')),
      // Poche al giorno: completa gli articoli senza foto e sostituisce quelle
      // non pertinenti, restando sotto la quota oraria di Unsplash.
      photos: await safely('foto', () => assignPhotos({ limit: 150 })),
      cleaned: await safely('pulizia contatori', purgeExpired),
      tracked: await safely('crediti foto', () => trackPending({ limit: 15 })),
    };
  }
  return { status: body.error ? 502 : 200, body };
}
