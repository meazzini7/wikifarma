import Link from 'next/link';
import { notFound } from 'next/navigation';
import PostCard from '@/components/PostCard';
import { letterOf } from '@/lib/categories';
import { getCatalog } from '@/lib/related';

const LETTERS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

// Pagine statiche per lettera: servite dalla cache, nessun costo per visita.
export function generateStaticParams() {
  return LETTERS.map((letter) => ({ letter }));
}

export const revalidate = 43200;

export async function generateMetadata({ params }) {
  const letter = (await params).letter.toUpperCase();
  return {
    title: `Medicinali con la ${letter}: elenco A-Z | WikiFarma`,
    description: `Schede dei medicinali che iniziano per ${letter}: a cosa servono, come si usano, avvertenze, interazioni ed effetti indesiderati.`,
    alternates: { canonical: `/encyclopedia/${letter}` },
  };
}

export default async function EncyclopediaLetterPage({ params }) {
  const letter = (await params).letter.toUpperCase();
  if (!LETTERS.includes(letter)) notFound();

  const drugs = (await getCatalog()).filter((p) => p.category === 'Farmaco');
  const filled = new Set(drugs.map((p) => letterOf(p.title)));
  const items = drugs.filter((p) => letterOf(p.title) === letter).sort((a, b) => a.title.localeCompare(b.title, 'it'));

  return (
    <div className="section-home">
      <header className="page-head">
        <h1>Medicinali con la {letter}</h1>
        <p>A cosa servono, come si usano, avvertenze e interazioni. Prima di assumerli leggi sempre il foglio illustrativo ufficiale.</p>
      </header>
      <nav className="az-letters" aria-label="Lettere">
        {LETTERS.map((l) => (
          <Link
            key={l}
            href={`/encyclopedia/${l}`}
            prefetch={false}
            className={l === letter ? 'active' : filled.has(l) || !drugs.length ? '' : 'off'}
            aria-current={l === letter ? 'page' : undefined}
          >
            {l}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <p className="empty">Nessuna scheda per la lettera {letter}. Prova con la ricerca qui sopra.</p>
      ) : (
        <div className="news-grid">
          {items.map((p) => (
            <PostCard key={p.slug} item={p} showTag={false} />
          ))}
        </div>
      )}
    </div>
  );
}
