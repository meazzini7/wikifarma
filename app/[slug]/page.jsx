import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getPostBySlug, getRecommendedPosts } from '@/lib/firestore';
import { SITE_URL } from '@/lib/constants';
import { isTranslatable, SUPPORTED_LANGS } from '@/lib/translate';
import AffiliateBox from '@/components/AffiliateBox';
import ArticleLayout from '@/components/ArticleLayout';
import Breadcrumb from '@/components/Breadcrumb';
import FavoriteButton from '@/components/FavoriteButton';
import JsonLd from '@/components/JsonLd';
import ReadingTracker from '@/components/ReadingTracker';
import ShareButtons from '@/components/ShareButtons';
import { categoryHref, categoryLabel } from '@/lib/categories';
import { getRelated } from '@/lib/related';
import { getAffiliateProducts } from '@/lib/affiliate';
import { coverUrl } from '@/lib/coverUrl';
import { keepShort } from '@/lib/shortCache';
import { getMergedSlug } from '@/lib/redirects';
import { excerptOf } from '@/lib/text';

// Pagina generata alla prima visita e poi servita dalla cache. SENZA
// generateStaticParams (anche vuoto) Next considera la rotta dinamica e ignora
// `revalidate`: ogni visita rifaceva query e rendering ("no-store").
export const revalidate = 43200;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};

  const description = excerptOf(post.content, 158);
  const image = coverUrl(post.title, post.category, post.image_url);

  // Solo le lingue gia' tradotte (cache su post.translations) finiscono nei
  // tag hreflang: pubblicizzarle tutte invitava i crawler a generare
  // traduzioni nuove (chiamata Gemini + scrittura) solo per indicizzarle.
  const languages = { it: `${SITE_URL}/${post.slug}`, 'x-default': `${SITE_URL}/${post.slug}` };
  if (isTranslatable(post.category)) {
    Object.keys(SUPPORTED_LANGS).forEach((code) => {
      if (post.translations?.[code]) languages[code] = `${SITE_URL}/${code}/${post.slug}`;
    });
  }

  return {
    title: `${post.title} | WikiFarma`,
    description,
    alternates: { canonical: `/${post.slug}`, languages },
    openGraph: { title: post.title, description, url: `${SITE_URL}/${post.slug}`, type: 'article', siteName: 'WikiFarma', locale: 'it_IT', images: [image] },
    twitter: { card: 'summary_large_image', title: post.title, description, images: [image] },
  };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    // Guida unita a un'altra: si va a quella (lib/merge.js).
    const mergedInto = await getMergedSlug(slug);
    if (mergedInto) permanentRedirect(`/${mergedInto}`);
    await keepShort();
    notFound();
  }

  // Correlati pertinenti (tema/stile/parole del titolo + popolarita'); se non
  // disponibili si ripiega sugli ultimi della stessa categoria.
  const rel = await getRelated(post, { lang: 'it' });
  const related = rel
    ? rel.related
    : (await getRecommendedPosts([post.category], new Set([post.slug]), 5)).map((r) => ({
        slug: r.slug, title: r.title, category: r.category, image_url: r.image_url, href: `/${r.slug}`,
      }));

  const isDrug = post.category === 'Farmaco';
  const affiliate = getAffiliateProducts(post);
  const url = `${SITE_URL}/${post.slug}`;
  const created = post.created_at?.toDate?.();
  const updated = post.updated_at?.toDate?.() || created;
  const publisher = { '@type': 'Organization', name: 'WikiFarma', url: SITE_URL };

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': isDrug ? 'MedicalWebPage' : 'Article',
          headline: post.title,
          description: excerptOf(post.content, 200),
          image: coverUrl(post.title, post.category, post.image_url),
          url,
          inLanguage: 'it',
          datePublished: created?.toISOString(),
          dateModified: updated?.toISOString(),
          author: publisher,
          publisher,
          mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: categoryLabel(post.category), item: `${SITE_URL}${categoryHref(post.category, post.title)}` },
            { '@type': 'ListItem', position: 3, name: post.title, item: url },
          ],
        }}
      />
      <ArticleLayout
        post={post}
        title={post.title}
        content={post.content}
        updated={updated ? { iso: updated.toISOString(), text: updated.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }) } : null}
        related={related}
        popular={rel?.popular}
        top={<Breadcrumb category={post.category} title={post.title} />}
        actions={
          <>
            <FavoriteButton post={{ id: post.id, slug: post.slug, title: post.title, category: post.category, image_url: post.image_url || null }} />
            <ShareButtons url={url} title={post.title} slug={post.slug} />
          </>
        }
        notice={
          <>
            <ReadingTracker post={{ id: post.id, slug: post.slug, title: post.title, category: post.category, image_url: post.image_url || null }} />
            <p className="ai-note">
              Testo redatto con l’aiuto dell’intelligenza artificiale: può contenere errori e non sostituisce il medico.{' '}
              <Link href="/come-lavoriamo">Come lavoriamo</Link>
            </p>
          </>
        }
        afterBody={
          <>
            {isDrug && (
              <div className="official-box">
                <p>
                  <b>Prima di prendere un medicinale leggi il foglio illustrativo ufficiale.</b> Dosi, avvertenze e interazioni aggiornate
                  sono pubblicate dall’Agenzia Italiana del Farmaco.
                </p>
                <a href="https://www.aifa.gov.it/riassunto-caratteristiche-e-foglio-illustrativo" target="_blank" rel="noopener">
                  Cerca il foglio illustrativo sul sito AIFA →
                </a>
              </div>
            )}
            <AffiliateBox items={affiliate.items} theme={affiliate.theme} slug={post.slug} />
            <p className="disclaimer-box">
              Queste informazioni sono generali e non sostituiscono il parere del medico o del farmacista. In emergenza chiama il 112.
            </p>
          </>
        }
      />
    </>
  );
}
