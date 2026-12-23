// Indirizzi delle guide unite: la pagina vecchia rimanda (308) a quella che la
// contiene, cosi' link, preferiti e posizioni su Google non si perdono. Si legge
// solo quando un articolo non esiste (mai nelle visite normali).
import { cache } from './reactCache';
import { getAdminDb, isFirebaseAdminConfigured } from './firebaseAdmin';

export const REDIRECTS = 'redirects';

export const getMergedSlug = cache(async (slug) => {
  if (!isFirebaseAdminConfigured() || !/^[a-z0-9-]{1,300}$/i.test(String(slug || ''))) return null;
  const snap = await getAdminDb().collection(REDIRECTS).doc(slug).get();
  const to = snap.exists ? snap.data().to : null;
  return to && to !== slug ? to : null;
});
