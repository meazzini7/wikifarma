import Link from 'next/link';

export const metadata = {
  title: 'Come lavoriamo | WikiFarma',
  description: 'Come nascono i testi di WikiFarma, che ruolo ha l’intelligenza artificiale, come scegliamo gli argomenti e come si finanzia il sito.',
  alternates: { canonical: '/come-lavoriamo' },
};

export default function HowWeWorkPage() {
  return (
    <div className="privacy-content">
      <h1>Come lavoriamo</h1>
      <p>WikiFarma spiega in parole semplici medicinali, disturbi comuni e benessere. Ecco cosa puoi aspettarti e cosa no.</p>

      <h2>Chi scrive i testi</h2>
      <p>
        I testi sono redatti con l’aiuto dell’intelligenza artificiale e pubblicati dopo controlli automatici su completezza e
        formato. Non sono scritti né verificati da un medico, quindi possono contenere errori o informazioni superate.
      </p>

      <h2>Come usare le informazioni</h2>
      <p>
        Usale per capire meglio un argomento e preparare le domande da fare al medico o al farmacista. Non usarle per iniziare,
        cambiare o interrompere una cura. Per i medicinali fa fede il foglio illustrativo ufficiale, che trovi sul{' '}
        <a href="https://www.aifa.gov.it/riassunto-caratteristiche-e-foglio-illustrativo" target="_blank" rel="noopener">sito dell’AIFA</a>.
        In emergenza chiama il 112.
      </p>

      <h2>Come scegliamo gli argomenti</h2>
      <p>Guardiamo, in forma aggregata, quali temi vengono letti di più e per più tempo, e diamo spazio anche ad argomenti nuovi.</p>

      <h2>Immagini</h2>
      <p>Le foto arrivano da Unsplash, con il nome dell’autore, e sono illustrative.</p>

      <h2>Come si finanzia il sito</h2>
      <p>
        Con la pubblicità di Google e con i link di affiliazione Amazon, sempre segnalati. Gli inserzionisti non scelgono gli
        argomenti e non leggono i testi prima della pubblicazione.
      </p>

      <h2>Hai trovato un errore?</h2>
      <p>
        Scrivici dalla pagina <Link href="/contact">Contatti</Link> indicando l’articolo: lo correggiamo o lo togliamo.
      </p>
    </div>
  );
}
