import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from './firebaseAdmin';
import { assignPhotoToNewPost } from './unsplash';
import { subjectKey } from './subject';
import { callGemini } from './gemini';
import { cleanGeneratedContent } from './cleanContent';
import { sendNewArticleEmail } from './email';

function slugify(title, uniqueSuffix) {
  // NFD toglie gli accenti (verita' -> verita, non "verit"), cosi' lo slug resta leggibile.
  const base = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return `${base.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${uniqueSuffix}`;
}

// Un'unica lettura di tutti i titoli esistenti, invece di una query Firestore
// per ogni candidato: con ~200 farmaci in lista e la maggior parte gia'
// esistenti, il controllo uno-alla-volta richiedeva decine di round-trip
// sequenziali (misurato: oltre 25s), superando il tempo massimo di
// esecuzione della funzione serverless del cron e facendolo fallire con un
// 500 senza mai generare nulla.
async function getExistingTitleSet(db) {
  const snap = await db.collection('posts').select('title').get();
  return new Set(snap.docs.map((doc) => doc.data().title));
}

// Stessa lettura unica, ma con titoli in minuscolo: serve alla strategia per
// scartare i doppioni senza dipendere da maiuscole o suffissi.
export async function getExistingTitlesLower() {
  const set = await getExistingTitleSet(getAdminDb());
  return new Set([...set].map((t) => String(t || '').toLowerCase()));
}

// Filtro anti-doppioni comune a tutte le scelte: scarta titoli gia' esistenti e
// soggetti gia' trattati con un'altra formula ("La verita' su X" dopo "Guida
// completa a X", o la stessa guida con l'anno diverso).
export function freeTopics(topics, existingLower) {
  const subjects = new Set([...existingLower].map(subjectKey));
  return topics.filter((t) => !existingLower.has(t.toLowerCase()) && !subjects.has(subjectKey(t)));
}

// Un articolo automatico e' gia' uscito oggi (UTC)? Garantisce "1 articolo al
// giorno" chiunque chiami il cron: GitHub Actions, il vecchio cron-job.org
// ancora attivo, un avvio manuale. Gli articoli creati a mano dall'admin non
// hanno gen_mode e non contano.
export async function publishedToday(now = new Date()) {
  const snap = await getAdminDb().collection('posts').orderBy('created_at', 'desc').limit(8).select('title', 'gen_mode', 'created_at').get();
  const day = now.toISOString().slice(0, 10);
  const hit = snap.docs.map((d) => d.data()).find((x) => x.gen_mode && x.created_at?.toDate?.().toISOString().slice(0, 10) === day);
  return hit ? hit.title : null;
}

// Controllo qualita' minimo prima di pubblicare: testo abbastanza lungo,
// strutturato e non interrotto a meta'. Se non passa si prova un altro modello.
export function isPublishable(raw) {
  const html = cleanGeneratedContent(raw);
  const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const headings = (html.match(/<h[23][\s>]/gi) || []).length;
  return text.length >= 3000 && headings >= 3 && /(>|[.!?»"')])$/.test(html.trim());
}

// brief: indicazioni editoriali apprese dalle performance (lib/strategy.js),
// iniettate nel prompt. genMode: 'exploit' (argomento scelto dalla strategia)
// o 'explore' (scelta casuale) - salvato sul post per poter misurare se la
// strategia batte il caso.
export async function generateAndSaveArticle({ topic, category, type, promptBuilder, uniqueSuffix, brief, genMode, deadlineMs }) {
  const raw = await callGemini(promptBuilder(topic, brief), { accept: isPublishable, timeoutMs: 200000, deadlineMs, tier: deadlineMs < 60000 ? 'fast' : 'quality' });
  if (!raw) {
    console.error(`Nessun testo pubblicabile per "${topic}" (categoria ${category}).`);
    return { error: 'Nessun modello AI ha prodotto un testo pubblicabile (vedi log).' };
  }

  const content = cleanGeneratedContent(raw);
  const slug = slugify(topic, uniqueSuffix);
  // Il numero "#1234" serve solo a evitare doppioni nella scelta dell'argomento:
  // non deve comparire nel titolo mostrato ai lettori.
  const title = topic.replace(/\s*#\d{3,6}\s*$/, '').trim();

  const db = getAdminDb();
  let docRef;
  try {
    docRef = await db.collection('posts').add({
      title,
      title_lower: title.toLowerCase(),
      slug,
      content,
      category,
      type,
      image_url: null,
      gen_mode: genMode || 'explore',
      created_at: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('Scrittura post su Firestore fallita:', err);
    return { error: `Scrittura Firestore fallita: ${err.message}` };
  }

  // Foto Unsplash unica per l'articolo (se configurata). Mai bloccante: senza
  // foto resta comunque la copertina generata dal titolo.
  const photoId = await assignPhotoToNewPost(docRef, {
    title,
    category,
    snippet: content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 400),
  });

  await sendNewArticleEmail({ title, slug, category });

  return { created: true, title, slug, photo: photoId };
}
