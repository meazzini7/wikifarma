'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getRecent } from '@/lib/recent';

// "Riprendi la lettura" in home: solo per chi e' gia' stato qui. I dati sono nel
// browser del lettore.
export default function ContinueReading() {
  const [items, setItems] = useState([]);
  useEffect(() => setItems(getRecent().slice(0, 4)), []);
  if (!items.length) return null;
  return (
    <section className="section-home">
      <h2 className="block-title">Riprendi la lettura</h2>
      <div className="resume-grid">
        {items.map((r) => (
          <Link key={r.slug} href={`/${r.slug}`} className="resume-card" prefetch={false}>
            <span>{r.title}</span>
            <span className="resume-bar" aria-hidden="true">
              <i style={{ width: `${Math.round(Math.max(0.04, r.progress || 0) * 100)}%` }} />
            </span>
            <small>{(r.progress || 0) >= 0.9 ? 'Letto' : (r.progress || 0) < 0.05 ? 'Appena aperto' : `Letto al ${Math.round(r.progress * 100)}%`}</small>
          </Link>
        ))}
      </div>
    </section>
  );
}
