export const metadata = {
  title: 'Privacy Policy | WikiFarma',
  description: 'Informativa sulla privacy di WikiFarma.it',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="privacy-content">
      <h1>Privacy Policy di WikiFarma.it</h1>
      <p>Ultimo aggiornamento: 23 dicembre 2026</p>

      <p>
        Benvenuto su WikiFarma. La tua privacy è importante per noi: questa pagina descrive quali
        dati raccogliamo e come li utilizziamo.
      </p>

      <h3>Dati raccolti</h3>
      <p>
        Se accedi con il tuo account Google usiamo il tuo indirizzo email per associare al tuo
        profilo gli articoli salvati, la cronologia di lettura e i controlli dei sintomi. Senza
        accesso non salviamo il testo dei controlli dei sintomi.
      </p>

      <h3>Controllo sintomi</h3>
      <p>
        Il testo che scrivi viene inviato a Google (servizio Gemini) per generare la risposta: non
        inserire nome o altri dati che ti identificano. La risposta è prodotta da
        un&apos;intelligenza artificiale, può contenere errori e non è una diagnosi. Se hai
        effettuato l&apos;accesso, testo e risposta vengono salvati nel tuo profilo e sono visibili
        solo a te. Per evitare abusi contiamo le richieste con un codice ricavato
        dall&apos;indirizzo IP, che cambia ogni giorno e da cui non salviamo l&apos;indirizzo.
      </p>

      <h3>Dati che restano nel tuo browser</h3>
      <p>
        Gli ultimi articoli letti, il punto a cui sei arrivato e la dimensione del testo sono
        salvati solo sul tuo dispositivo. Puoi cancellare la cronologia dalla pagina Per te. I
        calcolatori non inviano i valori che inserisci.
      </p>

      <h3>Google AdSense</h3>
      <p>
        Utilizziamo Google AdSense per mostrare annunci pubblicitari. Google può utilizzare cookie
        per personalizzare gli annunci in base alle tue visite precedenti su questo o altri siti.
        Puoi disattivare la pubblicità personalizzata visitando le{' '}
        <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">
          impostazioni annunci di Google
        </a>
        .
      </p>

      <h3>Affiliazione Amazon</h3>
      <p>
        WikiFarma partecipa al Programma di Affiliazione Amazon EU: in qualità di Affiliato Amazon
        riceviamo un guadagno dagli acquisti idonei effettuati tramite i link ai prodotti presenti
        negli articoli, senza alcun costo aggiuntivo per te. I link sono contrassegnati come
        sponsorizzati. Quando clicchi, Amazon può usare i propri cookie secondo la sua informativa.
      </p>

      <h3>Google Analytics</h3>
      <p>
        Utilizziamo Google Analytics (GA4) per analizzare in forma aggregata l&apos;utilizzo del
        sito e migliorare i nostri contenuti.
      </p>

      <h3>Contatti</h3>
      <p>
        Per qualsiasi domanda relativa alla privacy scrivi a{' '}
        <a href="mailto:privacy@wikifarma.it">privacy@wikifarma.it</a>.
      </p>
    </div>
  );
}
