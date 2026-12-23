'use client';

import { useEffect, useState } from 'react';
import { trackEvent } from '@/lib/gtag';

export default function ShareButtons({ url, title, slug }) {
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => setNative(typeof navigator.share === 'function'), []);
  const track = (method) => trackEvent('share', { method, content_type: 'article', item_id: slug });

  async function handleShare() {
    track(native ? 'native' : 'copy');
    try {
      if (native) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // condivisione annullata o non disponibile
    }
  }

  return (
    <>
      <a
        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="tool-btn"
        onClick={() => track('whatsapp')}
      >
        WhatsApp
      </a>
      <button type="button" className="tool-btn" onClick={handleShare}>
        {copied ? 'Link copiato ✓' : native ? 'Condividi' : 'Copia link'}
      </button>
    </>
  );
}
