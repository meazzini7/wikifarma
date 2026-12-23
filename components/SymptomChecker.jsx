'use client';

import { useState } from 'react';
import Link from 'next/link';
import { login, useUser } from '@/lib/useUser';
import { trackEvent } from '@/lib/gtag';
import { answerHtml, LEVELS, redFlag } from '@/lib/symptoms';
import { loadSearchIndex } from '@/lib/searchIndex';
import { search } from '@/lib/searchEngine';

const EXAMPLES = ['Febbre a 38 e mal di gola da due giorni', 'Mal di schiena dopo aver sollevato un peso', 'Bruciore di stomaco dopo i pasti'];

function Emergency({ kind }) {
  if (kind === 'crisis') {
    return (
      <div className="calc-result tone-bad">
        <p className="calc-value">Non restare solo con questo peso</p>
        <p>Se sei in pericolo adesso chiama il 112. Se hai bisogno di parlare con qualcuno, Telefono Amico Italia risponde ogni giorno dalle 9 a mezzanotte.</p>
        <p className="btn-row">
          <a href="tel:112" className="btn-main btn-alert">Chiama il 112</a>
          <a href="tel:0223272327" className="btn-main">Telefono Amico 02 2327 2327</a>
        </p>
      </div>
    );
  }
  return (
    <div className="calc-result tone-bad">
      <p className="calc-value">Potrebbe essere un’emergenza</p>
      <p>Quello che descrivi può richiedere un intervento immediato. Non aspettare e non metterti alla guida: chiama il 112 e segui le indicazioni.</p>
      <a href="tel:112" className="btn-main btn-alert">Chiama il 112</a>
    </div>
  );
}

const List = ({ title, items }) =>
  items.length ? (
    <>
      <h3>{title}</h3>
      <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </>
  ) : null;

export default function SymptomChecker() {
  const user = useUser();
  const [symptoms, setSymptoms] = useState('');
  const [state, setState] = useState({ step: 'idle' }); // idle | loading | done | flag | error
  const [articles, setArticles] = useState([]);

  async function analyze(e) {
    e.preventDefault();
    const text = symptoms.trim();
    setArticles([]);
    if (text.length < 5) return setState({ step: 'error', error: 'Scrivi qualche parola in più sui sintomi.' });
    // I segnali di pericolo non aspettano la rete.
    const flag = redFlag(text);
    if (flag) return setState({ step: 'flag', flag });

    setState({ step: 'loading' });
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms: text }),
      });
      const data = await res.json();
      if (data.flag) return setState({ step: 'flag', flag: data.flag });
      if (!res.ok || !data.answer) return setState({ step: 'error', error: data.error || 'Qualcosa non ha funzionato. Riprova tra poco.' });
      setState({ step: 'done', answer: data.answer });
      trackEvent('diagnosis_completed', { logged_in: Boolean(user), level: data.answer.level });
      if (user) {
        import('@/lib/firestore')
          .then((m) => m.saveDiagnosis({ userEmail: user.email, symptoms: text, response: answerHtml(data.answer) }))
          .catch(() => {});
      }
      const index = await loadSearchIndex().catch(() => null);
      if (index) {
        const found = new Map();
        data.answer.keywords.forEach((k) => search(index, k, 2).forEach((h) => found.set(h.slug, h)));
        setArticles([...found.values()].slice(0, 5));
      }
    } catch {
      setState({ step: 'error', error: 'Errore di connessione. Riprova.' });
    }
    return undefined;
  }

  const a = state.answer;
  return (
    <>
      <p className="disclaimer-box">
        <b>Non è una diagnosi.</b> Risponde un’intelligenza artificiale, che può sbagliare. Se stai molto male chiama subito il 112.
      </p>
      <form className="calc" onSubmit={analyze}>
        <label className="calc-field">
          <span>Cosa senti, da quando, e la tua età</span>
          <textarea
            value={symptoms}
            maxLength={1000}
            rows={5}
            placeholder="Es. Ho 35 anni, da due giorni ho febbre a 38, mal di gola e tosse secca"
            onChange={(e) => setSymptoms(e.target.value)}
          />
        </label>
        {!symptoms && (
          <div className="chips chips-small">
            {EXAMPLES.map((x) => (
              <button type="button" key={x} onClick={() => setSymptoms(x)}>{x}</button>
            ))}
          </div>
        )}
        <button type="submit" className="btn-main" disabled={state.step === 'loading'}>
          {state.step === 'loading' ? 'Sto valutando…' : 'Controlla i sintomi'}
        </button>
        <p className="calc-hint">
          Il testo viene inviato a Google Gemini per generare la risposta: non scrivere nome o dati che ti identificano.{' '}
          {user === null && (
            <button type="button" className="link-btn" onClick={login}>Accedi per salvare lo storico</button>
          )}
          {user && 'La risposta viene salvata nel tuo profilo.'}
        </p>
        <div aria-live="polite">
          {state.step === 'error' && <p className="calc-error">{state.error}</p>}
          {state.step === 'flag' && <Emergency kind={state.flag} />}
          {state.step === 'done' && (
            <div className={`calc-result tone-${LEVELS[a.level].tone}`}>
              <p className="calc-value">{LEVELS[a.level].label}</p>
              <p>{a.summary}</p>
              {a.level === 'emergency' && <a href="tel:112" className="btn-main btn-alert">Chiama il 112</a>}
              <List title="Cosa puoi fare" items={a.todo} />
              <List title="Quando preoccuparsi" items={a.alarm} />
              <List title="Possibili cause" items={a.causes} />
            </div>
          )}
        </div>
      </form>
      {articles.length > 0 && (
        <section className="related-articles">
          <h2>Leggi sull’argomento</h2>
          <ul className="title-list">
            {articles.map((x) => (
              <li key={x.slug}><Link href={`/${x.slug}`}>{x.title}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
