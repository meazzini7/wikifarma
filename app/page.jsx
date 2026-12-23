import Link from 'next/link';
import ContinueReading from '@/components/ContinueReading';
import JsonLd from '@/components/JsonLd';
import PostCard from '@/components/PostCard';
import SearchBox from '@/components/SearchBox';
import { getCatalog, getPopularItems } from '@/lib/related';
import { TOOLS } from '@/lib/toolsCatalog';
import { SITE_URL } from '@/lib/constants';

export const revalidate = 3600;

const description = 'Schede dei medicinali dalla A alla Z, guide su sintomi, rimedi e costi delle cure, calcolatori gratuiti e consigli di benessere.';

export const metadata = {
  title: 'WikiFarma: farmaci, sintomi, rimedi e benessere',
  description,
  alternates: { canonical: '/' },
  openGraph: { title: 'WikiFarma: farmaci, sintomi, rimedi e benessere', description, url: '/', type: 'website', siteName: 'WikiFarma', locale: 'it_IT' },
};

export default async function HomePage() {
  const [catalog, popular] = await Promise.all([getCatalog(), getPopularItems(17)]);
  const count = (fn) => catalog.filter(fn).length;
  const sections = [
    { href: '/encyclopedia/A', title: 'Medicinali A-Z', text: 'A cosa servono, avvertenze, interazioni', n: count((p) => p.category === 'Farmaco'), unit: 'schede' },
    { href: '/problems', title: 'Problemi e rimedi', text: 'Cause, cosa fare, costi delle cure', n: count((p) => p.category === 'Problemi Frequenti'), unit: 'guide' },
    { href: '/wellness', title: 'Benessere', text: 'Alimentazione, sonno, movimento', n: count((p) => p.category !== 'Farmaco' && p.category !== 'Problemi Frequenti'), unit: 'guide' },
    { href: '/strumenti', title: 'Calcolatori', text: 'IMC, pressione, calorie, gravidanza', n: TOOLS.length, unit: 'strumenti' },
  ];
  const [lead, ...recent] = catalog.slice(0, 9);
  // Mai lo stesso articolo (e la stessa foto) due volte nella pagina.
  const latest = new Set(catalog.slice(0, 9).map((p) => p.slug));
  const mostRead = popular.filter((p) => !latest.has(p.slug)).slice(0, 8);

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'WikiFarma',
          url: SITE_URL,
          inLanguage: 'it',
          publisher: { '@type': 'Organization', name: 'WikiFarma', url: SITE_URL, logo: `${SITE_URL}/icon-512.png` },
          potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/cerca?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
        }}
      />
      <section className="hero">
        <h1>Capire la salute, in parole semplici</h1>
        <p>Medicinali, disturbi comuni, costi delle cure e benessere: cerca quello che ti serve.</p>
        <SearchBox />
        {popular.length > 0 && (
          <div className="hero-popular">
            <span>Più letti:</span>
            {popular.slice(0, 3).map((p) => (
              <Link key={p.slug} href={p.href} prefetch={false}>{p.title}</Link>
            ))}
          </div>
        )}
      </section>

      <section className="section-home section-first">
        <div className="cat-grid">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} className="cat-box">
              <b>{s.title}</b>
              <span>{s.text}</span>
              {s.n > 0 && <small>{s.n} {s.unit}</small>}
            </Link>
          ))}
        </div>
      </section>

      <ContinueReading />

      {lead && (
        <section className="section-home">
          <h2 className="block-title">Ultime uscite</h2>
          <div className="lead-grid">
            <div className="lead-card"><PostCard item={lead} excerpt /></div>
            {recent.map((p) => (
              <PostCard key={p.slug} item={p} />
            ))}
          </div>
        </section>
      )}

      <section className="section-home">
        <div className="block-head">
          <h2 className="block-title">Calcolatori gratuiti</h2>
        </div>
        <div className="tool-grid grid-4">
          {TOOLS.map((t) => (
            <Link key={t.id} href={`/strumenti/${t.id}`} className="tool-card" prefetch={false}>
              <span aria-hidden="true">{t.icon}</span>
              <b>{t.name}</b>
              <small>{t.short}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="band">
        <div>
          <h2>Non sai se preoccuparti?</h2>
          <p>Descrivi i sintomi: ti aiutiamo a capire quanto è urgente e a chi rivolgerti. Non è una diagnosi e non sostituisce il medico.</p>
        </div>
        <Link href="/diagnosis" className="btn-main btn-light">Controlla i sintomi</Link>
      </section>

      {mostRead.length > 0 && (
        <section className="section-home">
          <div className="block-head">
            <h2 className="block-title">I più letti del momento</h2>
            <Link href="/tendenza">Vedi la classifica</Link>
          </div>
          <div className="news-grid grid-4">
            {mostRead.map((p) => (
              <PostCard key={p.slug} item={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
