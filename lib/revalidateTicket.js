// Biglietto usa e getta per dire al sito "c'e' un articolo nuovo" senza una
// password condivisa: il cron (che puo' scrivere su Firestore) lascia un codice
// casuale, il sito lo verifica e lo cancella. Vale 10 minuti.
import { randomUUID } from 'node:crypto';
import { getAdminDb, isFirebaseAdminConfigured } from './firebaseAdmin';

const VALID_MS = 10 * 60000;
const ref = (id) => getAdminDb().collection('rate_limits').doc(`avviso_${id}`);

export async function createTicket() {
  const id = randomUUID();
  await ref(id).set({ expires_at: new Date(Date.now() + VALID_MS) });
  return id;
}

export async function redeemTicket(id) {
  if (!isFirebaseAdminConfigured() || !/^[0-9a-f-]{36}$/.test(String(id || ''))) return false;
  const snap = await ref(id).get();
  if (!snap.exists) return false;
  await ref(id).delete();
  return snap.data().expires_at.toMillis() > Date.now();
}
