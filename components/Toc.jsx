'use client';

import { useEffect, useState } from 'react';

// Indice dell'articolo: su desktop resta visibile accanto al testo ed evidenzia
// la sezione che si sta leggendo; su telefono e' un riquadro apribile.
export default function Toc({ items, title, mobile = false }) {
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    if (mobile) return undefined;
    const seen = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
        const first = items.find((i) => seen.get(i.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: '-80px 0px -60% 0px' }
    );
    items.forEach((i) => {
      const el = document.getElementById(i.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [items, mobile]);

  const list = (
    <ol>
      {items.map((i) => (
        <li key={i.id}>
          <a href={`#${i.id}`} className={current === i.id ? 'current' : ''}>{i.text}</a>
        </li>
      ))}
    </ol>
  );

  if (mobile) {
    return (
      <details className="toc toc-mobile">
        <summary>{title}</summary>
        {list}
      </details>
    );
  }
  return (
    <nav className="toc" aria-label={title}>
      <p className="toc-title">{title}</p>
      {list}
    </nav>
  );
}
