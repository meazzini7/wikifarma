import AdSlot from '@/components/AdSlot';
import ArticleTools from '@/components/ArticleTools';
import ReadingProgress from '@/components/ReadingProgress';
import RelatedSection, { PopularList } from '@/components/RelatedSection';
import SafeImage from '@/components/SafeImage';
import Toc from '@/components/Toc';
import { insertReadAlso, readingMinutes, splitHtmlAt, stripGeneratedImages, withHeadingIds } from '@/lib/content';
import { normalizeArticleHtml } from '@/lib/formatContent';

// Testi dell'interfaccia per lingua (le pagine tradotte portano il traffico estero).
const UI = {
  it: { toc: 'In questa pagina', more: 'Continua a leggere', popular: 'I più letti del momento', also: 'Leggi anche', min: 'min di lettura', photo: 'Foto', listen: 'Ascolta', pause: 'Pausa', resume: 'Riprendi', textSize: 'Cambia dimensione del testo' },
  en: { toc: 'On this page', more: 'Keep reading', popular: 'Most read right now', also: 'Read also', min: 'min read', photo: 'Photo', listen: 'Listen', pause: 'Pause', resume: 'Resume', textSize: 'Change text size' },
  es: { toc: 'En esta página', more: 'Sigue leyendo', popular: 'Lo más leído ahora', also: 'Lee también', min: 'min de lectura', photo: 'Foto', listen: 'Escuchar', pause: 'Pausa', resume: 'Reanudar', textSize: 'Cambiar tamaño del texto' },
  fr: { toc: 'Sur cette page', more: 'Continuez la lecture', popular: 'Les plus lus du moment', also: 'À lire aussi', min: 'min de lecture', photo: 'Photo', listen: 'Écouter', pause: 'Pause', resume: 'Reprendre', textSize: 'Changer la taille du texte' },
  de: { toc: 'Auf dieser Seite', more: 'Weiterlesen', popular: 'Aktuell am meisten gelesen', also: 'Auch interessant', min: 'Min. Lesezeit', photo: 'Foto', listen: 'Anhören', pause: 'Pause', resume: 'Fortsetzen', textSize: 'Textgröße ändern' },
};

// Pagina articolo, uguale per l'italiano e le traduzioni.
//   top: percorso o link sopra il titolo; actions: pulsanti in piu'; afterBody: riquadri dopo il testo
export default function ArticleLayout({ lang = 'it', post, title, content, updated, related = [], popular = [], top, actions, notice, afterBody }) {
  const ui = UI[lang];
  const { html, toc } = withHeadingIds(normalizeArticleHtml(stripGeneratedImages(content || '')));
  const body = related[0] ? insertReadAlso(html, related[0], ui.also) : html;
  const adSlot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE || '';
  const parts = adSlot ? splitHtmlAt(body) : [body];
  const showToc = toc.length >= 3;

  return (
    <div className="article-page" lang={lang === 'it' ? undefined : lang}>
      <ReadingProgress />
      <article className="article-main">
        {top}
        <h1 className="article-title">{title}</h1>
        <p className="article-meta">
          {updated ? <><time dateTime={updated.iso}>{updated.text}</time> · </> : null}
          {readingMinutes(content)} {ui.min}
        </p>
        <div className="article-actions">
          <ArticleTools lang={lang} labels={{ listen: ui.listen, pause: ui.pause, resume: ui.resume, textSize: ui.textSize }} />
          {actions}
        </div>
        <figure className="article-figure">
          <SafeImage src={post.image_url} category={post.category} alt={title} className="article-main-img" priority />
          {post.photo?.author && (
            <figcaption className="photo-credit">
              {ui.photo}: <a href={post.photo.author_url} target="_blank" rel="noopener noreferrer nofollow">{post.photo.author}</a> /{' '}
              <a href="https://unsplash.com/?utm_source=wikifarma&utm_medium=referral" target="_blank" rel="noopener noreferrer nofollow">Unsplash</a>
            </figcaption>
          )}
        </figure>
        {notice}
        {showToc && <Toc items={toc} title={ui.toc} mobile />}
        <div className="article-body">
          <div className="article-content" dangerouslySetInnerHTML={{ __html: parts[0] }} />
          {parts[1] && (
            <>
              <AdSlot slot={adSlot} />
              <div className="article-content" dangerouslySetInnerHTML={{ __html: parts[1] }} />
            </>
          )}
        </div>
        {afterBody}
      </article>
      <aside className="article-side">
        <div className="article-side-sticky">
          {showToc && <Toc items={toc} title={ui.toc} />}
          <PopularList heading={ui.popular} items={popular} />
        </div>
      </aside>
      <div className="article-more">
        <RelatedSection heading={ui.more} items={related.slice(1, 5)} showTag={lang === 'it'} />
      </div>
    </div>
  );
}
