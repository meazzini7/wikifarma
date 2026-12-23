// Public read helpers for the "posts" collection. Firestore rules allow
// unauthenticated reads on posts, so the client SDK can be used directly
// from Server Components without a service account.
import { cache } from './reactCache';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { displayTitle } from './subject';

const POSTS = 'posts';
const DIAGNOSES = 'diagnoses';

function toDoc(docSnap) {
  return { id: docSnap.id, ...docSnap.data() };
}

// Articolo: come sopra, col titolo ripulito per i lettori (lib/subject.js).
function toPost(docSnap) {
  const data = toDoc(docSnap);
  return { ...data, title: displayTitle(data.title) };
}

// Wrapped in React's cache() so generateMetadata and the page component
// (entrambi chiamano getPostBySlug per la stessa pagina) condividono una
// sola query Firestore invece di due per ogni richiesta.
export const getPostBySlug = cache(async (slug) => {
  const q = query(collection(db, POSTS), where('slug', '==', slug), limit(1));
  const snap = await getDocs(q);
  // Firestore irraggiungibile: la query torna vuota "dalla cache locale". Non e'
  // un articolo inesistente, e un 404 finirebbe in cache per ore.
  if (snap.empty && snap.metadata.fromCache) throw new Error('Firestore non raggiungibile');
  if (snap.empty) return null;
  return toPost(snap.docs[0]);
});

export async function getRecentPosts(max = 9) {
  const q = query(collection(db, POSTS), orderBy('created_at', 'desc'), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map(toPost);
}

export async function getRecommendedPosts(categories, excludeSlugs = new Set(), max = 12) {
  if (!categories || categories.length === 0) {
    const recent = await getRecentPosts(max + excludeSlugs.size);
    return recent.filter((p) => !excludeSlugs.has(p.slug)).slice(0, max);
  }
  const q = query(collection(db, POSTS), where('category', 'in', categories.slice(0, 10)), limit(80));
  const snap = await getDocs(q);
  const docs = snap.docs.map(toPost).filter((p) => !excludeSlugs.has(p.slug));
  docs.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  return docs.slice(0, max);
}

// Diagnoses: written by the client under the user's own authenticated
// session (Firestore rules enforce userEmail === request.auth.token.email),
// so no server-side credential is needed here.
export async function saveDiagnosis({ userEmail, symptoms, response }) {
  await addDoc(collection(db, DIAGNOSES), {
    userEmail,
    symptoms,
    response,
    created_at: serverTimestamp(),
  });
}

export async function getUserDiagnoses(userEmail, max = 10) {
  const q = query(collection(db, DIAGNOSES), where('userEmail', '==', userEmail), limit(100));
  const snap = await getDocs(q);
  const docs = snap.docs.map(toDoc);
  docs.sort((a, b) => (b.created_at?.toMillis?.() || 0) - (a.created_at?.toMillis?.() || 0));
  return docs.slice(0, max);
}
