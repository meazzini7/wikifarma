// Dopo che un cron pubblica un nuovo articolo, invalida SOLO le pagine che lo
// mostrano. Questo permette di tenere TTL ISR lunghi (meno rigenerazioni =
// meno Active CPU) senza perdere freschezza: i nuovi contenuti compaiono
// subito, il resto resta in cache.
import { revalidatePath, revalidateTag } from 'next/cache';

export function revalidateAfterPublish(result) {
  try {
    revalidatePath('/');
    revalidatePath('/wellness');
    revalidatePath('/problems');
    revalidatePath('/encyclopedia/[letter]', 'page');
    revalidatePath('/sitemap.xml');
    revalidateTag('related', { expire: 0 });
    revalidatePath('/tendenza');
    revalidatePath('/api/search-index');
    revalidatePath('/api/catalog');
    [result?.slug, ...(result?.slugs || [])].filter(Boolean).forEach((slug) => {
      revalidatePath(`/${slug}`);
      ['en', 'es', 'fr', 'de'].forEach((lang) => revalidatePath(`/${lang}/${slug}`));
    });
  } catch (err) {
    console.error('revalidateAfterPublish:', err);
  }
}
