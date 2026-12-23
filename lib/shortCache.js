import { unstable_cache } from 'next/cache';

// Accorcia la cache della pagina che la chiama (Next tiene la scadenza piu' breve
// tra quelle usate): per i risultati provvisori, es. "articolo non trovato" o
// traduzione non riuscita, che altrimenti resterebbero in cache per ore o giorni.
export const keepShort = unstable_cache(async () => true, ['breve'], { revalidate: 600 });
