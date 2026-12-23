'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@/lib/useUser';
import { getRecent, saveRecent } from '@/lib/recent';

const progressNow = () => {
  const el = document.querySelector('.article-body');
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  return Math.min(1, Math.max(0, (window.innerHeight - r.top) / r.height));
};

// Ricorda a che punto si era arrivati (solo nel browser) e propone di riprendere.
// Per chi ha un account registra anche la lettura, usata da "Per te".
export default function ReadingTracker({ post }) {
  const user = useUser();
  const [resume, setResume] = useState(null);

  useEffect(() => {
    const old = getRecent().find((x) => x.slug === post.slug);
    if (old && old.progress > 0.25 && old.progress < 0.9 && window.scrollY < 200 && !window.location.hash) setResume(old.progress);

    const entry = { slug: post.slug, title: post.title, category: post.category, image_url: post.image_url || null };
    const save = () => saveRecent({ ...entry, progress: progressNow() });
    let timer = 0;
    const onScroll = () => {
      if (!timer) {
        timer = setTimeout(() => {
          timer = 0;
          save();
        }, 1500);
      }
    };
    saveRecent({ ...entry, progress: 0 });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.slug]);

  useEffect(() => {
    if (user) import('@/lib/favorites').then((m) => m.recordView(user.email, post));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, post.id]);

  if (!resume) return null;
  return (
    <button
      type="button"
      className="resume-btn"
      onClick={() => {
        const r = document.querySelector('.article-body').getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + r.height * resume - window.innerHeight * 0.8, behavior: 'smooth' });
        setResume(null);
      }}
    >
      Riprendi da dove eri arrivato ({Math.round(resume * 100)}%)
    </button>
  );
}
