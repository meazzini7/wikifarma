'use client';

import { useEffect, useState } from 'react';
import { login, useUser } from '@/lib/useUser';
import { trackEvent } from '@/lib/gtag';

const favorites = () => import('@/lib/favorites');

export default function FavoriteButton({ post }) {
  const user = useUser();
  const [fav, setFav] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setFav(false);
      return;
    }
    favorites().then((m) => m.isFavorited(user.email, post.id)).then(setFav).catch(() => {});
  }, [user, post.id]);

  async function handleClick() {
    if (!user) {
      login();
      return;
    }
    setLoading(true);
    try {
      const m = await favorites();
      if (fav) {
        await m.removeFavorite(user.email, post.id);
      } else {
        await m.addFavorite(user.email, post);
        trackEvent('favorite_added', { post_slug: post.slug, category: post.category });
      }
      setFav(!fav);
    } catch {
      alert('Non è stato possibile salvare. Riprova tra poco.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button type="button" className="tool-btn" onClick={handleClick} disabled={loading} aria-pressed={fav}>
      {fav ? '❤️ Salvato' : '🤍 Salva'}
    </button>
  );
}
