// Regole di stile condivise da tutti i prompt: ora che la generazione è
// stata dimezzata (un articolo al giorno invece di due, vedi api/cron/*),
// investiamo il tempo/token risparmiati in qualità - testi che leggano come
// scritti da un professionista italiano competente, non da un modello che
// riempie una scaletta. Vietato inventare studi, percentuali o citazioni
// specifiche: la profondità deve venire da sfumature cliniche reali e da
// un contesto italiano concreto (nomi commerciali, fasce di prezzo SSN vs
// privato, quando rivolgersi al medico), mai da statistiche fabbricate.
export const STYLE_RULES = `Regole di stile obbligatorie:
- Scrivi come un professionista italiano esperto che scrive per un pubblico colto ma non specialistico, non come un assistente AI che riempie una scaletta.
- Varia il ritmo: alterna frasi brevi e incisive a frasi più articolate. Non aprire più di due paragrafi di fila con lo stesso tipo di connettivo (evita l'abuso di "Inoltre,", "Infine,", "È importante notare che", "In conclusione,").
- Niente saluti, niente preamboli, niente frasi tipo "Ecco l'articolo" o "Spero questo sia utile". Zero meta-commenti sul fatto di essere un'IA.
- Sii specifico e concreto: nomi di principi attivi, dosaggi tipici, tempistiche realistiche, quando è il caso di rivolgersi a un medico/specialista. Evita generalità vaghe che si potrebbero scrivere su qualsiasi argomento.
- NON inventare studi scientifici, percentuali, statistiche o fonti specifiche che non conosci con certezza. Se serve dare un'indicazione di evidenza, usa formulazioni prudenti e generiche ("le linee guida cliniche indicano", "è opinione diffusa tra gli specialisti") invece di citare numeri o studi inesistenti.
- NON promettere guarigioni e NON usare parole come "definitivo", "miracoloso", "garantito". Mai suggerire di sospendere o cambiare una terapia senza il medico.
- Copri l'argomento con respiro reale: sfumature, eccezioni, casi limite, differenze tra situazioni diverse - non solo la superficie più ovvia.`;

// Indicazioni editoriali apprese dai dati reali di performance del portale
// (lib/strategy.js). Vuote finche' i dati non bastano a dire qualcosa.
function briefBlock(brief) {
  if (!brief) return '';
  return `
Indicazioni editoriali apprese dalle performance reali del portale (applicale solo se coerenti con l'argomento e senza mai citarle nel testo):
${brief}`;
}

export function buildDrugPrompt(topic, brief) {
  return `Scrivi la scheda informativa di "${topic}" per pazienti italiani, con il rigore di un farmacista esperto.
${STYLE_RULES}${briefBlock(brief)}
NON INSERIRE SALUTI, NON SCRIVERE 'ECCO LA GUIDA'. INIZIA SUBITO CON <h2>.
Struttura OBBLIGATORIA (usa <h2>, <p>, <ul><li> dove utile):
<h2>In breve</h2> (<ul> con 4 <li> di una frase: a cosa serve, come si prende, l'avvertenza piu' importante, se serve la ricetta)
<h2>A cosa serve ${topic}</h2>
<h2>Come funziona</h2>
<h2>Efficacia</h2>
<h2>Come si usa</h2>
<h2>Avvertenze</h2>
<h2>Interazioni</h2>
<h2>Controindicazioni</h2>
<h2>Effetti indesiderati</h2>
<h2>Domande frequenti</h2> (3-4 domande reali dei pazienti: <h3>domanda</h3><p>risposta breve</p>)
Nella sezione Efficacia non inventare studi specifici: descrivi il consenso clinico generale e il profilo di efficacia/sicurezza noto per la classe di farmaco, in modo qualitativo.
Nella sezione Come si usa indica dosaggi e modalità solo se corrispondono al foglio illustrativo italiano e li conosci con certezza, per un adulto medio; altrimenti rimanda al foglio illustrativo e al medico.
Lunghezza: almeno 900 parole complessive, con contenuto reale in ogni sezione (non riempitivo).`;
}

export function buildAdminBlogPrompt(topic, brief) {
  return `Scrivi un articolo di salute completo e approfondito su "${topic}", per un portale italiano di informazione medica.
${STYLE_RULES}${briefBlock(brief)}
Usa <h2> per i titoli di sezione e <p> per i paragrafi, <ul><li> dove aiuta la leggibilità.
Inserisci un box consiglio pratico e specifico (non generico): <div class="box-tip"><b>Consiglio pratico:</b> ...</div>.
NON INSERIRE SALUTI, NON SCRIVERE 'ECCO L'ARTICOLO'. INIZIA SUBITO CON <h2>.
La PRIMA sezione e' sempre <h2>In breve</h2> seguita da <ul> con 3-4 <li> di una frase: la risposta diretta a chi ha fretta.
L'ULTIMA sezione e' sempre <h2>Domande frequenti</h2> con 3-4 domande reali dei lettori: <h3>domanda</h3><p>risposta breve e diretta</p>.
Struttura consigliata: apri inquadrando il problema/argomento con concretezza, sviluppa 3-5 sezioni tematiche distinte (cause, meccanismi, cosa fare in pratica, quando preoccuparsi), chiudi con qualcosa di realmente utile, non un riassunto generico.
Lunghezza: almeno 800 parole.`;
}

export function buildWellnessPrompt(topic, brief) {
  return `Scrivi un articolo per la sezione 'Benessere' di un portale di salute italiano, approfondito e specifico, su: "${topic}".
${STYLE_RULES}${briefBlock(brief)}
NON INSERIRE SALUTI, INIZIA SUBITO CON <h2>.
La PRIMA sezione e' sempre <h2>In breve</h2> seguita da <ul> con 3-4 <li> di una frase: la risposta diretta a chi ha fretta.
L'ULTIMA sezione e' sempre <h2>Domande frequenti</h2> con 3-4 domande reali dei lettori: <h3>domanda</h3><p>risposta breve e diretta</p>.
Struttura HTML (adatta liberamente il numero di sezioni al contenuto, non forzare sempre lo stesso schema):
- 3-5 blocchi <h2>Titolo Paragrafo</h2> + <p>Testo approfondito con contenuto reale, non riempitivo</p>, eventualmente con <ul><li>
- una sezione <h3>Curiosità</h3> con un dettaglio genuinamente interessante e specifico sull'argomento (non ovvio)
- una chiusura pratica con indicazioni applicabili, non un riepilogo generico
Lunghezza: almeno 800 parole, con contenuto sostanzioso in ogni sezione.`;
}

export function buildProblemsPrompt(topic, brief) {
  return `Scrivi una guida "Problem Solving" approfondita e concreta per un portale di salute italiano su: "${topic}".
${STYLE_RULES}${briefBlock(brief)}
NON INSERIRE SALUTI, INIZIA SUBITO CON <h2>. Usa <h2>, <p>, <ul><li>.
La PRIMA sezione e' sempre <h2>In breve</h2> seguita da <ul> con 3-4 <li> di una frase: la risposta diretta a chi ha fretta.
L'ULTIMA sezione e' sempre <h2>Domande frequenti</h2> con 3-4 domande reali dei lettori: <h3>domanda</h3><p>risposta breve e diretta</p>.
Copri, dove pertinente all'argomento: cause reali e meno ovvie, cosa fare in pratica, quando è il caso di rivolgersi a un medico/specialista invece di gestire il problema da soli, e se rilevante un'indicazione realistica di costi in Italia (fascia di prezzo pubblico/privato, senza cifre inventate con falsa precisione - usa range plausibili).
Lunghezza: almeno 800 parole, con profondità reale su ogni punto trattato.`;
}
