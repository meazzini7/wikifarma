'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadSearchIndex } from '@/lib/searchIndex';
import { search } from '@/lib/searchEngine';
import { categoryLabel } from '@/lib/categories';
import { trackEvent } from '@/lib/gtag';

// Ricerca con suggerimenti istantanei (indice scaricato al primo tocco). Invio
// senza un suggerimento scelto apre la pagina dei risultati /cerca.
export default function SearchBox({ compact = false, autoFocus = false, placeholder = 'Cerca un farmaco, un sintomo, un tema…' }) {
  const router = useRouter();
  const id = useId();
  const box = useRef(null);
  const [value, setValue] = useState('');
  const [index, setIndex] = useState(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const warmUp = () => {
    if (!index) loadSearchIndex().then(setIndex).catch(() => {});
  };

  useEffect(() => {
    const close = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const hits = open && index ? search(index, value, compact ? 6 : 8) : [];
  const query = value.trim();
  const showBox = open && query.length >= 2 && Boolean(index);

  function goTo(slug) {
    setOpen(false);
    setValue('');
    trackEvent('search', { search_term: query });
    router.push(`/${slug}`);
  }

  function submit(e) {
    e.preventDefault();
    if (active >= 0 && hits[active]) return goTo(hits[active].slug);
    if (query.length < 2) return undefined;
    setOpen(false);
    trackEvent('search', { search_term: query });
    return router.push(`/cerca?q=${encodeURIComponent(query)}`);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') setOpen(false);
    if (!hits.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % hits.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a <= 0 ? hits.length - 1 : a - 1));
    }
  }

  return (
    <form ref={box} className={`search${compact ? ' search-compact' : ''}`} role="search" action="/cerca" onSubmit={submit}>
      <input
        className="search-field"
        type="search"
        name="q"
        value={value}
        placeholder={compact ? 'Cerca…' : placeholder}
        aria-label="Cerca nel sito"
        role="combobox"
        aria-expanded={showBox}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        onFocus={() => {
          warmUp();
          setOpen(true);
        }}
        onChange={(e) => {
          warmUp();
          setValue(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      <button type="submit" className="search-submit" aria-label="Cerca">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
      </button>
      {showBox && (
        <ul className="search-list" id={`${id}-list`} role="listbox">
          {hits.map((h, i) => (
            <li key={h.slug} id={`${id}-${i}`} role="option" aria-selected={i === active}>
              <a
                href={`/${h.slug}`}
                className={i === active ? 'active' : ''}
                tabIndex={-1}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  goTo(h.slug);
                }}
              >
                <span>{h.title}</span>
                <small>{categoryLabel(h.category)}</small>
              </a>
            </li>
          ))}
          {hits.length === 0 && <li className="search-empty">Nessun titolo trovato. Prova con una parola sola.</li>}
        </ul>
      )}
    </form>
  );
}
