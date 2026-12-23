// App Firebase e configurazione pubblica (identificativi, non segreti). Separata
// da Firestore e Auth: le pagine che non li usano non ne scaricano il codice.
import { initializeApp, getApps, getApp } from 'firebase/app';
import { FIREBASE_PROJECT_ID } from './constants';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export default getApps().length ? getApp() : initializeApp(firebaseConfig);
