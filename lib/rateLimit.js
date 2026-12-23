// Limite d'uso del controllo sintomi: ogni richiesta costa una chiamata a Gemini,
// senza un tetto chiunque potrebbe consumare la quota che serve agli articoli.
// Contatore in Firestore (condiviso tra le istanze); l'IP non si salva mai in
// chiaro: resta solo un'impronta che cambia ogni giorno.
import { createHash } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb, isFirebaseAdminConfigured } from './firebaseAdmin';

const PER_HOUR = 8;
const PER_DAY_ALL = 400;
const local = new Map();

async function bump(id, expires) {
  if (!isFirebaseAdminConfigured()) {
    if (local.size > 5000) local.clear();
    local.set(id, (local.get(id) || 0) + 1);
    return local.get(id);
  }
  const ref = getAdminDb().collection('rate_limits').doc(id);
  await ref.set({ n: FieldValue.increment(1), expires_at: expires }, { merge: true });
  return (await ref.get()).data()?.n || 1;
}

// Pulizia quotidiana dei contatori e dei biglietti scaduti (dal cron).
export async function purgeExpired() {
  const db = getAdminDb();
  const snap = await db.collection('rate_limits').where('expires_at', '<', new Date()).limit(400).get();
  if (snap.empty) return { deleted: 0 };
  const batch = db.batch();
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  return { deleted: snap.size };
}

// true = consentito
export async function allowDiagnosis(ip) {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const hour = now.toISOString().slice(0, 13);
  const secret = process.env.FIREBASE_ADMIN_PRIVATE_KEY || 'locale';
  const who = createHash('sha256').update(`${ip}|${day}|${secret}`).digest('hex').slice(0, 24);
  const expires = new Date(now.getTime() + 2 * 86400000);
  try {
    const [mine, all] = await Promise.all([bump(`${who}_${hour}`, expires), bump(`all_${day}`, expires)]);
    return mine <= PER_HOUR && all <= PER_DAY_ALL;
  } catch (err) {
    console.error('rateLimit:', err);
    return true;
  }
}
