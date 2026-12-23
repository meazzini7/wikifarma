import { SITE_URL } from '@/lib/constants';
import { TOOLS } from '@/lib/toolsCatalog';
import { getSitemapPosts } from '@/lib/related';

export const revalidate = 43200;

const LETTERS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

const STATIC_ROUTES = [
  { path: '', priority: 1, changeFrequency: 'daily' },
  ...LETTERS.map((l) => ({ path: `encyclopedia/${l}`, priority: 0.7, changeFrequency: 'weekly' })),
  { path: 'wellness', priority: 0.8, changeFrequency: 'daily' },
  { path: 'problems', priority: 0.8, changeFrequency: 'daily' },
  { path: 'tendenza', priority: 0.8, changeFrequency: 'daily' },
  { path: 'strumenti', priority: 0.8, changeFrequency: 'monthly' },
  ...TOOLS.map((t) => ({ path: `strumenti/${t.id}`, priority: 0.8, changeFrequency: 'monthly' })),
  { path: 'come-lavoriamo', priority: 0.3, changeFrequency: 'yearly' },
  { path: 'diagnosis', priority: 0.7, changeFrequency: 'monthly' },
  { path: 'privacy', priority: 0.2, changeFrequency: 'yearly' },
  { path: 'contact', priority: 0.2, changeFrequency: 'yearly' },
];

export default async function sitemap() {
  const staticEntries = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}/${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Senza articoli (Firestore irraggiungibile) si lancia un errore e resta online la
  // sitemap precedente: una sitemap vuota direbbe a Google che il sito e' sparito.
  const posts = await getSitemapPosts();
  const postEntries = posts.map(({ slug, updated_at }) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified: updated_at ? new Date(updated_at) : undefined,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));
  // Solo le traduzioni gia' pronte: elencarle tutte farebbe partire traduzioni in massa.
  const translationEntries = posts.flatMap(({ slug, updated_at, langs }) =>
    langs.map((lang) => ({
      url: `${SITE_URL}/${lang}/${slug}`,
      lastModified: updated_at ? new Date(updated_at) : undefined,
      changeFrequency: 'monthly',
      priority: 0.5,
    }))
  );

  return [...staticEntries, ...postEntries, ...translationEntries];
}
