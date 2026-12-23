// Firebase client SDK - safe to run in the browser. Access is governed by
// Firestore security rules, and Auth restricts sign-in.
import { getFirestore } from 'firebase/firestore';
import app from './firebaseApp';

export { getFirebaseAuth, googleProvider } from './firebaseAuth';
export const db = getFirestore(app);
export default app;
