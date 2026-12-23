'use client';

export default function ErrorPage({ reset }) {
  return (
    <div className="section-home message-page">
      <h1>La pagina non si è caricata</h1>
      <p>È un problema nostro e di solito dura poco.</p>
      <button type="button" className="btn-main" onClick={reset}>Riprova</button>
    </div>
  );
}
