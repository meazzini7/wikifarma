import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import app from './firebaseApp';

export const googleProvider = new GoogleAuthProvider();

// getAuth() validates the API key immediately and throws if it's missing or
// malformed. Lazily initializing it (only called from client-side effects/
// handlers, never at module load) keeps server-side prerendering safe even
// if NEXT_PUBLIC_FIREBASE_* env vars are misconfigured.
let _auth;
export function getFirebaseAuth() {
  if (!_auth) _auth = getAuth(app);
  return _auth;
}
