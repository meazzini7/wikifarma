'use client';

// Indice di ricerca condiviso da tutti i componenti della pagina: si scarica una
// volta sola, al primo utilizzo (focus sulla ricerca), e resta in cache HTTP.
import { buildIndex } from './searchEngine';

let promise = null;

export function loadSearchIndex() {
  if (!promise) {
    promise = fetch('/api/search-index')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(buildIndex)
      .catch((err) => {
        promise = null;
        throw err;
      });
  }
  return promise;
}
