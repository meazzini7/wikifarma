'use client';

import { useEffect, useRef, useState } from 'react';
import { trackEvent } from '@/lib/gtag';

const SIZES = ['normal', 'large', 'xlarge'];
const VOICES = { it: 'it-IT', en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' };

// Ascolto (sintesi vocale del dispositivo: gratis, nessun dato inviato) e
// dimensione del testo, ricordata per le letture successive.
export default function ArticleTools({ lang = 'it', labels }) {
  const [state, setState] = useState('idle'); // idle | playing | paused
  const [canSpeak, setCanSpeak] = useState(false);
  const [size, setSize] = useState('normal');
  const run = useRef(0);

  useEffect(() => {
    setCanSpeak('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
    try {
      const saved = localStorage.getItem('wf_text');
      if (SIZES.includes(saved)) setSize(saved);
    } catch {
      // storage non disponibile
    }
    return () => {
      run.current += 1;
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    document.querySelector('.article-page')?.setAttribute('data-text', size);
  }, [size]);

  function changeSize() {
    const next = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length];
    setSize(next);
    try {
      localStorage.setItem('wf_text', next);
    } catch {
      // storage non disponibile
    }
  }

  function toggleListen() {
    const synth = window.speechSynthesis;
    if (state === 'playing') {
      synth.pause();
      return setState('paused');
    }
    if (state === 'paused') {
      synth.resume();
      return setState('playing');
    }
    // Un blocco per paragrafo: molti browser si fermano sui testi lunghi.
    const blocks = [...document.querySelectorAll('.article-content h2, .article-content h3, .article-content p, .article-content li')]
      .filter((el) => !el.closest('.read-also') && !(el.tagName === 'P' && el.closest('li')))
      .map((el) => el.textContent.trim())
      .filter(Boolean);
    if (!blocks.length) return undefined;
    run.current += 1;
    const mine = run.current;
    synth.cancel();
    const next = (i) => {
      if (mine !== run.current) return;
      if (i >= blocks.length) {
        setState('idle');
        return;
      }
      const u = new SpeechSynthesisUtterance(blocks[i]);
      u.lang = VOICES[lang] || 'it-IT';
      u.onend = () => next(i + 1);
      u.onerror = () => mine === run.current && setState('idle');
      synth.speak(u);
    };
    next(0);
    trackEvent('article_listen', { lang });
    return setState('playing');
  }

  return (
    <>
      {canSpeak && (
        <button type="button" className="tool-btn" onClick={toggleListen}>
          {state === 'playing' ? `⏸ ${labels.pause}` : state === 'paused' ? `▶ ${labels.resume}` : `🔊 ${labels.listen}`}
        </button>
      )}
      <button type="button" className="tool-btn" onClick={changeSize} aria-label={labels.textSize} title={labels.textSize}>
        <span aria-hidden="true">A</span>
        <span aria-hidden="true" style={{ fontSize: '1.25em' }}>A</span>
      </button>
    </>
  );
}
