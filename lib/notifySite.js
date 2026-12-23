// Dice al sito di rigenerare subito home, elenchi, ricerca, sitemap e le pagine
// indicate. Se non riesce, le pagine si aggiornano da sole alla scadenza della cache.
import { SITE_URL } from './constants';
import { createTicket } from './revalidateTicket';

export async function notifySite({ slugs = [] } = {}) {
  try {
    const res = await fetch(`${SITE_URL}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slugs, ticket: await createTicket() }),
      signal: AbortSignal.timeout(20000),
    });
    return { revalidated: res.ok, http: res.status };
  } catch (err) {
    return { revalidated: false, reason: err.message };
  }
}
