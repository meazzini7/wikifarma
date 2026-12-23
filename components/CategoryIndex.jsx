import Link from 'next/link';
import PostCard from '@/components/PostCard';

const slugId = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Elenco completo di una categoria: ultime uscite con foto, poi TUTTI i titoli
// divisi per tema. Prima se ne vedevano al massimo 50 e gli altri articoli
// non avevano nessun link: ne' i lettori ne' Google li trovavano.
export default function CategoryIndex({ title, intro, items, latest = 8 }) {
  const groups = new Map();
  items.forEach((p) => {
    const key = p.themeLabel || 'Altri temi';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });
  const sections = [...groups.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([label, list]) => ({ label, id: slugId(label), list: [...list].sort((a, b) => a.title.localeCompare(b.title, 'it')) }));

  return (
    <div className="section-home">
      <header className="page-head">
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>
      {items.length === 0 ? (
        <p className="empty">Nessuna guida disponibile in questo momento.</p>
      ) : (
        <>
          <nav className="chips" aria-label="Temi">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.label} <small>{s.list.length}</small>
              </a>
            ))}
          </nav>
          <h2 className="block-title">Ultime uscite</h2>
          <div className="news-grid">
            {items.slice(0, latest).map((p) => (
              <PostCard key={p.slug} item={p} showTag={false} excerpt />
            ))}
          </div>
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="theme-block">
              <h2 className="block-title">{s.label}</h2>
              <ul className="title-list">
                {s.list.map((p) => (
                  <li key={p.slug}>
                    <Link href={p.href} prefetch={false}>{p.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
