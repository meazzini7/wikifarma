'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loadSearchIndex } from '@/lib/searchIndex';
import { buildIndex, search } from '@/lib/searchEngine';
import { categoryLabel } from '@/lib/categories';
import { TOOLS } from '@/lib/toolsCatalog';

const toolIndex = buildIndex(TOOLS.map((t) => [t.id, `${t.name} ${t.title}`, '', t.description]));

export default function SearchResults() {
  const initial = useSearchParams().get('q') || '';
  const [value, setValue] = useState(initial);
  const [index, setIndex] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => setValue(initial), [initial]);
  useEffect(() => {
    loadSearchIndex().then(setIndex).catch(() => setFailed(true));
  }, []);

  const query = value.trim();
  const hits = useMemo(() => (index ? search(index, query, 40) : []), [index, query]);
  const tools = useMemo(() => search(toolIndex, query, 2).map((h) => TOOLS.find((t) => t.id === h.slug)), [query]);

  return (
    <>
      <form
        className="search search-page"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          window.history.replaceState(null, '', `/cerca?q=${encodeURIComponent(query)}`);
          e.currentTarget.querySelector('input').blur();
        }}
      >
        <input
          className="search-field"
          type="search"
          value={value}
          autoFocus={!initial}
          placeholder="Es. mal di testa, Tachipirina, colesterolo"
          aria-label="Cerca nel sito"
          onChange={(e) => setValue(e.target.value)}
        />
      </form>
      <div aria-live="polite" className="search-status">
        {failed && 'La ricerca non è disponibile in questo momento. Riprova tra poco.'}
        {!failed && query.length >= 2 && index && (hits.length ? `${hits.length}${hits.length === 40 ? ' o più' : ''} risultati` : 'Nessun risultato. Prova con una parola sola o con il nome del principio attivo.')}
      </div>
      <ul className="results">
        {tools.map((t) => (
          <li key={t.id}>
            <Link href={`/strumenti/${t.id}`} prefetch={false}>
              <b>{t.name}</b>
              <small>Calcolatore · {t.short}</small>
            </Link>
          </li>
        ))}
        {hits.map((h) => (
          <li key={h.slug}>
            <Link href={`/${h.slug}`} prefetch={false}>
              <b>{h.title}</b>
              <small>{categoryLabel(h.category)}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
