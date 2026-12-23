'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PostCard from '@/components/PostCard';
import { clearRecent, getRecent } from '@/lib/recent';
import { recommend } from '@/lib/recommend';
import { login, useUser } from '@/lib/useUser';

// Funziona subito, senza account: usa le letture salvate nel browser. Con
// l'accesso si aggiungono i preferiti.
export default function ForYou() {
  const user = useUser();
  const [catalog, setCatalog] = useState(null);
  const [recent, setRecent] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setRecent(getRecent());
    fetch('/api/catalog')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('catalogo'))))
      .then(setCatalog)
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (!user) {
      setFavorites([]);
      return;
    }
    import('@/lib/favorites').then((m) => m.getUserFavorites(user.email)).then(setFavorites).catch(() => {});
  }, [user]);

  const personal = recent.length > 0 || favorites.length > 0;
  const items = catalog ? recommend(catalog, { recent, favorites }) : [];

  return (
    <div className="section-home">
      <header className="page-head">
        <h1>Per te</h1>
        <p>
          {personal
            ? 'Articoli vicini a quello che hai letto e salvato.'
            : 'Leggi qualche articolo e questa pagina si adatterà ai tuoi interessi. Intanto, ecco le ultime uscite.'}
        </p>
      </header>
      {failed && <p className="empty">Non è stato possibile caricare i consigli. Riprova tra poco.</p>}
      {!failed && !catalog && <p className="empty">Caricamento…</p>}
      <div className="news-grid">
        {items.map((p) => (
          <PostCard key={p.slug} item={p} />
        ))}
      </div>
      {recent.length > 0 && (
        <section className="theme-block">
          <div className="block-head">
            <h2 className="block-title">Letti di recente</h2>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                clearRecent();
                setRecent([]);
              }}
            >
              Cancella la cronologia
            </button>
          </div>
          <ul className="title-list">
            {recent.map((r) => (
              <li key={r.slug}><Link href={`/${r.slug}`} prefetch={false}>{r.title}</Link></li>
            ))}
          </ul>
        </section>
      )}
      <p className="calc-hint">
        La cronologia resta solo in questo browser.{' '}
        {user === null && <button type="button" className="link-btn" onClick={login}>Accedi per usare anche gli articoli salvati</button>}
      </p>
    </div>
  );
}
