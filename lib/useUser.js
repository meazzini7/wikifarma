'use client';

import { useEffect, useState } from 'react';

// Login caricato DOPO la pagina: il codice di Firebase Auth (pesante) serve solo
// a chi ha un account, quindi non deve rallentare chi arriva per leggere.
let modules = null;
function loadAuth() {
  if (!modules) {
    modules = Promise.all([import('firebase/auth'), import('./firebaseAuth')])
      .then(([sdk, own]) => ({ sdk, auth: own.getFirebaseAuth(), provider: own.googleProvider }))
      .catch((err) => {
        modules = null;
        throw err;
      });
  }
  return modules;
}

const whenIdle = (fn) => {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: 2500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 600);
  return () => clearTimeout(id);
};

// undefined = non ancora noto, null = non collegato, altrimenti l'utente
export function useUser() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    let off = null;
    let gone = false;
    const cancel = whenIdle(() => {
      loadAuth()
        .then(({ sdk, auth }) => {
          if (!gone) off = sdk.onAuthStateChanged(auth, setUser);
        })
        .catch(() => !gone && setUser(null));
    });
    return () => {
      gone = true;
      cancel();
      if (off) off();
    };
  }, []);
  return user;
}

export async function login() {
  try {
    const { sdk, auth, provider } = await loadAuth();
    await sdk.signInWithPopup(auth, provider);
  } catch (err) {
    // Finestra chiusa dall'utente: non e' un errore da mostrare.
    if (!/popup-closed|cancelled-popup/.test(err?.code || '')) alert('Accesso non riuscito. Riprova tra poco.');
  }
}

export async function logout() {
  const { sdk, auth } = await loadAuth();
  await sdk.signOut(auth);
}
