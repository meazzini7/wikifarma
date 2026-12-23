import PostCard from '@/components/PostCard';
import { getCatalog, getTrendingItems } from '@/lib/related';

// La classifica viene da Google Analytics (snapshot aggiornato ogni giorno dai
// cron) e la pagina si rigenera da sola: nessuna selezione manuale.
export const revalidate = 3600;

export const metadata = {
  title: 'Articoli di tendenza | WikiFarma',
  description: 'I 10 articoli di salute più letti e più apprezzati del momento su WikiFarma: i contenuti dove i lettori si fermano di più.',
  alternates: { canonical: '/tendenza' },
};

function formatTime(sec) {
  const s = Math.round(sec || 0);
  if (s < 10) return null;
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
}

export default async function TrendingPage() {
  const items = await getTrendingItems();
  // Finche' non ci sono abbastanza letture (o GA4 non e' collegato) la pagina
  // non resta vuota: mostra gli ultimi articoli pubblicati.
  const list = items.length ? items : (await getCatalog()).slice(0, 10);

  return (
    <section className="section-home">
      <header className="page-head">
        <h1>In tendenza</h1>
        <p>
          {items.length
            ? 'I 10 articoli più letti e più apprezzati delle ultime due settimane: contano le letture e il tempo dedicato. La classifica si aggiorna ogni giorno.'
            : 'La classifica si forma man mano che gli articoli vengono letti. Intanto, ecco gli ultimi pubblicati.'}
        </p>
      </header>
      <div className="news-grid">
        {list.map((a) => (
          <div key={a.slug} className="trending-item">
            {items.length > 0 && <span className="trending-rank">{a.rank}</span>}
            <PostCard item={a}>
              {items.length > 0 && (
                <p>
                  {a.views} {a.views === 1 ? 'lettura' : 'letture'}
                  {formatTime(a.avgSec) ? ` · tempo medio ${formatTime(a.avgSec)}` : ''}
                </p>
              )}
            </PostCard>
          </div>
        ))}
      </div>
    </section>
  );
}
