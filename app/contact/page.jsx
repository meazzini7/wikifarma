export const metadata = {
  title: 'Contatti | WikiFarma',
  description: 'Scrivi a WikiFarma per segnalare un errore, fare una richiesta o proporre una collaborazione.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <div className="privacy-content">
      <h1>Contatti</h1>
      <p>
        Hai trovato un errore, hai una richiesta o vuoi proporre una collaborazione? Scrivi a{' '}
        <a href="mailto:info@wikifarma.it">info@wikifarma.it</a>. Se segnali un errore, indica il titolo dell’articolo.
      </p>
      <p>Non possiamo dare consigli medici personali: per quelli rivolgiti al tuo medico o al farmacista.</p>
    </div>
  );
}
