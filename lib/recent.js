'use client';

// Letture recenti e preferenze salvate SOLO nel browser del lettore: nessun
// account, nessun dato inviato al server.
const KEY = 'wf_recent';
const MAX = 20;

export function getRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => x?.slug && x?.title) : [];
  } catch {
    return [];
  }
}

// Aggiunge o aggiorna una lettura; `progress` (0-1) non torna mai indietro.
export function saveRecent(entry) {
  try {
    const list = getRecent();
    const old = list.find((x) => x.slug === entry.slug);
    const next = { ...old, ...entry, progress: Math.max(old?.progress || 0, entry.progress || 0), at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify([next, ...list.filter((x) => x.slug !== entry.slug)].slice(0, MAX)));
  } catch {
    // storage pieno o disattivato: funzione facoltativa
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignorato
  }
}
