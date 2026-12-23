import Link from 'next/link';
import PostCard from '@/components/PostCard';

// Schede "Continua a leggere" e classifica "I piu' letti". Gli item arrivano
// gia' con titolo e link nella lingua giusta (lib/related.js), quindi vale anche
// per le pagine tradotte.
export default function RelatedSection({ heading, items, showTag = true }) {
  if (!items?.length) return null;
  return (
    <section className="related-articles">
      <h2>{heading}</h2>
      <div className="news-grid">
        {items.map((r) => (
          <PostCard key={r.href} item={r} showTag={showTag} />
        ))}
      </div>
    </section>
  );
}

export function PopularList({ heading, items }) {
  if (!items?.length) return null;
  return (
    <section className="popular-box">
      <h2>{heading}</h2>
      <ol className="popular-list">
        {items.map((p) => (
          <li key={p.href}>
            <Link href={p.href} prefetch={false}>{p.title}</Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
