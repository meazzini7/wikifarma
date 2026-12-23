'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SearchBox from '@/components/SearchBox';
import { login, logout, useUser } from '@/lib/useUser';
import { ADMIN_EMAIL } from '@/lib/constants';

const LINKS = [
  { href: '/encyclopedia/A', match: '/encyclopedia', label: 'Medicinali A-Z' },
  { href: '/problems', label: 'Problemi e rimedi' },
  { href: '/wellness', label: 'Benessere' },
  { href: '/strumenti', label: 'Calcolatori' },
  { href: '/diagnosis', label: 'Controllo sintomi' },
  { href: '/tendenza', label: 'In tendenza' },
];

export default function Navbar() {
  const user = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname() || '/';

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="nav">
      <div className="nav-container">
        <Link href="/" className="logo" aria-label="WikiFarma, pagina iniziale">
          WIKI<span>FARMA</span>
        </Link>

        <nav className={`nav-links${menuOpen ? ' open' : ''}`} id="menu" aria-label="Sezioni del sito">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={pathname.startsWith(l.match || l.href) ? 'current' : ''}>
              {l.label}
            </Link>
          ))}
          <Link href="/per-te" className={pathname === '/per-te' ? 'current' : ''}>
            Per te
          </Link>
          {user && user.email === ADMIN_EMAIL && <Link href="/admin">Admin</Link>}
          {user && <Link href="/profile">Profilo</Link>}
          {user === null && (
            <button type="button" className="nav-user" onClick={login}>
              Accedi
            </button>
          )}
          {user && (
            <button type="button" className="nav-user" onClick={logout}>
              Esci
            </button>
          )}
        </nav>

        {pathname !== '/' && pathname !== '/cerca' && <SearchBox compact />}
        <Link href="/cerca" className="nav-search" aria-label="Cerca nel sito">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.8-3.8" />
          </svg>
        </Link>
        <button
          type="button"
          className="nav-toggle"
          aria-label={menuOpen ? 'Chiudi il menu' : 'Apri il menu'}
          aria-expanded={menuOpen}
          aria-controls="menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
