import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getPostBySlug } from '@/lib/firestore';
import { getOrCreateTranslation, isTranslatable, SUPPORTED_LANGS } from '@/lib/translate';
import { SITE_URL } from '@/lib/constants';
import ArticleLayout from '@/components/ArticleLayout';
import { getRelated } from '@/lib/related';
import { coverUrl } from '@/lib/coverUrl';
import { displayTitle } from '@/lib/subject';
import { keepShort } from '@/lib/shortCache';
import { getMergedSlug } from '@/lib/redirects';
import { excerptOf } from '@/lib/text';

// Il nome della cartella e' [slug]/[articleSlug] perche' Next vuole lo stesso
// nome per i segmenti fratelli: qui "slug" e' la LINGUA, "articleSlug" l'articolo.
// generateStaticParams vuoto: vedi app/[slug]/page.jsx (senza, niente cache).
export const revalidate = 604800;
export const dynamicParams = true;
export const maxDuration = 60;
export function generateStaticParams() {
  return [];
}

const NOTES = {
  en: { back: 'Leggi in italiano', ai: 'Written and translated with the help of artificial intelligence: it may contain errors.', disclaimer: 'The information provided here does not replace medical advice. If in doubt, consult your doctor.' },
  es: { back: 'Leggi in italiano', ai: 'Redactado y traducido con ayuda de la inteligencia artificial: puede contener errores.', disclaimer: 'La información aquí proporcionada no sustituye el consejo médico. En caso de duda, consulta a tu médico.' },
  fr: { back: 'Leggi in italiano', ai: 'Rédigé et traduit à l’aide de l’intelligence artificielle : il peut contenir des erreurs.', disclaimer: 'Les informations fournies ici ne remplacent pas un avis médical. En cas de doute, consultez votre médecin.' },
  de: { back: 'Leggi in italiano', ai: 'Mit Hilfe künstlicher Intelligenz verfasst und übersetzt: Fehler sind möglich.', disclaimer: 'Die hier bereitgestellten Informationen ersetzen keine ärztliche Beratung. Wenden Sie sich im Zweifel an Ihren Arzt.' },
};

export async function generateMetadata({ params }) {
  const { slug: lang, articleSlug: slug } = await params;
  if (!SUPPORTED_LANGS[lang]) return {};
  const post = await getPostBySlug(slug);
  if (!post || !isTranslatable(post.category)) return {};
  const translated = await getOrCreateTranslation(post, lang);
  if (!translated) return {};

  // Solo le lingue gia' in cache (piu' quella appena servita) vanno in hreflang.
  const languages = { it: `${SITE_URL}/${slug}`, 'x-default': `${SITE_URL}/${slug}` };
  Object.keys(SUPPORTED_LANGS).forEach((code) => {
    if (code === lang || post.translations?.[code]) languages[code] = `${SITE_URL}/${code}/${slug}`;
  });
  const title = displayTitle(translated.title);
  const description = excerptOf(translated.content, 158);
  return {
    title: `${title} | WikiFarma`,
    description,
    alternates: { canonical: `/${lang}/${slug}`, languages },
    openGraph: { title, description, url: `${SITE_URL}/${lang}/${slug}`, type: 'article', siteName: 'WikiFarma', locale: lang, images: [coverUrl(title, post.category, post.image_url)] },
  };
}

export default async function TranslatedArticlePage({ params }) {
  const { slug: lang, articleSlug: slug } = await params;
  if (!SUPPORTED_LANGS[lang]) notFound();

  const post = await getPostBySlug(slug);
  if (!post) {
    const mergedInto = await getMergedSlug(slug);
    if (mergedInto) permanentRedirect(`/${lang}/${mergedInto}`);
    await keepShort();
    notFound();
  }
  const translated = isTranslatable(post.category) ? await getOrCreateTranslation(post, lang) : null;
  if (!translated) {
    // Traduzione assente o non riuscita: si riprova tra pochi minuti.
    await keepShort();
    redirect(`/${slug}`);
  }

  const note = NOTES[lang];
  const rel = await getRelated(post, { lang });
  return (
    <ArticleLayout
      lang={lang}
      post={post}
      title={displayTitle(translated.title)}
      content={translated.content}
      related={rel?.related}
      popular={rel?.popular}
      top={<nav className="breadcrumb"><a href={`/${slug}`} lang="it" hrefLang="it">{note.back}</a></nav>}
      notice={<p className="ai-note">{note.ai}</p>}
      afterBody={<p className="disclaimer-box">{note.disclaimer}</p>}
    />
  );
}
