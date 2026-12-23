# WikiFarma - Contesto Progetto

## Stack
- Next.js 16 (App Router, Turbopack, `proxy.js` al posto di middleware), React 19, Node 22; firebase 12 con override di @grpc/grpc-js (0 vulnerabilita' npm)
- Firebase: Auth (login Google), Firestore (database), Storage (configurato, non ancora usato attivamente)
- Firebase Admin SDK (`firebase-admin`) per operazioni server-side senza sessione utente (cron)
- Gemini API (server-side, mai esposta al client) per diagnosi AI e generazione articoli
- Resend per email transazionali (notifica nuovo articolo)
- `jose` per verificare i Firebase ID token lato server senza Firebase Admin (solo per gating admin su `/api/generate-article`)
- Deploy: Vercel, dominio wikifarma.it **collegato e live sul branch `main`**
- Firebase project ID: `wikifarma-db37a`
- Admin: solo `meazzini7@gmail.com` (vedi `lib/constants.js`)

## Origine
Migrazione da vecchio sito PHP/MySQL (one.com) a questo stack. 445 articoli sono stati migrati dal
vecchio database MySQL (poi ridotti a 383 dopo deduplicazione, vedi sotto). La logica di business
(routing, diagnosi AI, admin, generazione automatica) è stata replicata fedelmente dal PHP originale,
poi migliorata dove il vecchio codice aveva bug conosciuti (vedi "Bug ereditati dal vecchio sito").

## Struttura del codice

```
app/
  page.jsx                    Homepage (ricerca, sezioni, riprendi la lettura, ultime uscite, calcolatori, piu' letti)
  [slug]/page.jsx             Pagina articolo (dinamica, JSON-LD, canonical, correlati, condivisione)
  encyclopedia/page.jsx       Redirect a /encyclopedia/[letter] (compat per i vecchi link ?let=X)
  encyclopedia/[letter]/page.jsx  Enciclopedia A-Z, statica (generateStaticParams, 26 lettere)
  wellness/, problems/        Elenco COMPLETO per tema (components/CategoryIndex.jsx, dati da getCatalog)
  diagnosis/page.jsx          Controllo sintomi (components/SymptomChecker.jsx -> /api/diagnose)
  strumenti/, strumenti/[id]  Calcolatori sanitari (testi lib/toolsCatalog.js, formule lib/healthTools.js, UI components/HealthTool.jsx)
  cerca/                      Risultati di ricerca (noindex)
  come-lavoriamo/             Trasparenza: testi AI, fonti, finanziamento
  profile/page.jsx            Profilo utente: preferiti + storico diagnosi
  per-te/page.jsx             Consigli senza account (letture nel browser, lib/recent.js) + preferiti (lib/recommend.js)
  tendenza/page.jsx           "In tendenza": top 10 per letture x tempo di lettura (14 gg, da GA4), automatica
  admin/page.jsx              Pannello admin protetto (generazione articoli, eliminazione)
  admin/insights/page.jsx     Pannello SEGRETO di valutazione (temi/articoli che rendono, strategia, dove spingere)
  privacy/, contact/          Pagine statiche
  sitemap.js, robots.js       SEO tecnico (sitemap dinamica da Firestore, revalidate 3h)
  api/diagnose/               Gemini server-side per la diagnosi
  api/generate-article/       Generazione manuale da admin panel (protetta da lib/verifyAdmin.js)
  api/search-index, api/catalog  JSON statici (ISR 1h) per ricerca e "Per te": nessuna query Firestore dal browser
  api/admin/insights/         Dati del pannello insights (solo admin, verifica JWT; POST = ricostruisce la strategia)
  api/cron/drugs, content     Riserva (cron-job.org la chiama ancora alle 13 UTC): stesso runDaily, esce subito se l'articolo di oggi c'e' gia'
  api/revalidate/             POST con biglietto usa e getta scritto su Firestore dal runner (lib/revalidateTicket.js) o CRON_SECRET: invalida home/elenchi/sitemap/pagina nuova; chiamata dal runner di GitHub Actions

lib/
  firebaseApp/firebaseAuth/firebase.js  Client SDK diviso: Auth e Firestore si scaricano solo se servono (lib/useUser.js)
  firebaseAdmin.js             Admin SDK (solo cron, richiede FIREBASE_ADMIN_*)
  firestore.js                 Query pubbliche sulla collection posts
  favorites.js                  Preferiti + storico letture (collections favorites, reading_history)
  gemini.js, prompts.js         Client Gemini (SOLO modelli di testo stabili, con ripiego) + prompt ("In breve" in testa, FAQ in fondo)
  topicIdeas.js                 Nuovi argomenti proposti dall'AI quando le liste sono esaurite
  searchEngine.js, searchIndex.js  Ricerca nel browser: parole interne, plurali, errori di battitura
  symptoms.js, sanitizeHtml.js, rateLimit.js  Controllo sintomi: segnali di emergenza senza AI, risposta JSON validata, limite 8/ora per persona e 400/giorno
  shortCache.js                 keepShort(): cache di 10 minuti per 404 e traduzioni non riuscite
  cronRunners.js                runDaily: tutta la logica dei cron, senza Next (usata da route e da scripts/run-cron.mjs)
  reactCache.js                 cache() di React se disponibile (in Next), altrimenti no-op (runner fuori da Next)
  articleGenerator.js           Logica condivisa di generazione articolo (usata dai cron)
  unsplash.js, photoScenes.js    Foto Unsplash UNICHE per articolo: scene (query EN) -> pool in Firestore (photo_pools/{scena}) -> foto non
                                 ancora usata; credito al fotografo, download tracking, quota demo 50 req/h. Pure e testate senza rete
  audit.js, maintenance.js       Controllo/riparazione/riscrittura degli articoli difettosi (admin: components/MaintenanceBox.jsx,
                                 api/admin/maintenance). audit.js e' puro; i difetti 'fix' si riparano da soli, 'regen' si riscrivono con Gemini
  cover.js                      Copertine GENERATE DAL CODICE (SVG unico per titolo+categoria: colori/forme/testo da hash). Nessun file
                                 esterno => mai rotte, mai ripetute, mai senza immagine. coverUrl.js + app/api/cover (PNG edge, immutable)
                                 per og:image/JSON-LD. I vecchi image_url (pool Unsplash/pollinations) NON si usano piu' (SafeImage li ignora);
                                 stripGeneratedImages (content.js) toglie le immagini AI inline dai vecchi testi
  content.js                    Inserimento immagine inline a meta' articolo (tra due paragrafi)
  cleanContent.js                Pulizia output Gemini (fence, doc HTML completo, preamboli) + formatContent.js: testo markdown/senza <p> -> HTML
                                 (asterischi, elenchi, paragrafi). Applicato in generazione, in visualizzazione (pagine articolo) e dal pannello di manutenzione
  cronTopics.js, cronAuth.js     Liste argomenti + verifica secret cron esterno
  email.js                      Notifica Resend (degrada in silenzio se non configurata)
  verifyAdmin.js                 Verifica JWT Firebase (per gating /api/generate-article)
  gtag.js                        Helper eventi GA4 custom
  ga4.js                         Client GA4 Data API (runReport) col service account di Firebase Admin
  insightsSchema.js              SCHEMA_VERSION (5) dello snapshot, separato per non far importare il client GA4 alle pagine pubbliche
  related.js                     Correlati per pertinenza (tema/stile/parole/categoria + popolarita' GA), "piu' letti", anche per le
                                  pagine tradotte; candidati e popolari in Data Cache 6h
  affiliate.js                   Prodotti Amazon.it per tema (mappa fissa con ASIN reali: link /dp/ASIN?tag= + foto ufficiale dal widget
                                  immagini Associates; nessun prezzo); [] per temi sensibili
  insights.js                    Valutazione da GA4: punteggio prima settimana, gruppi, pesi, soglie, cache 12h
  performance.js                 Classificazione pura: tema (classifyTopic), stile del titolo, scelta pesata
  performanceData.js             Lettura Admin SDK dei metadati degli articoli
  strategy.js                    Piano di generazione: pesi da GA4 + brief/idee Gemini settimanali (strategy/current); dailyCategory = categoria
                                 del giorno (farmaco/benessere/problemi) scelta dai pesi, uguale per le due route cron (seed = data)
  subject.js                     displayTitle (titolo mostrato: niente anno, grammatica corretta; DB e slug invariati) e subjectKey: soggetto di un titolo (senza "La verita' su", "(Guida 2026)"...) per evitare guide doppie
  constants.js                   ADMIN_EMAIL, SITE_URL, GA_ID, ADSENSE_ID, AMAZON_TAG, PLACEHOLDER_IMAGE

components/
  Navbar.jsx, Footer.jsx        Layout globale (menu mobile hamburger)
  SearchBox.jsx, SearchResults.jsx  Ricerca istantanea in home, barra in alto e /cerca
  ArticleLayout.jsx              Pagina articolo unica per italiano e traduzioni (indice, ascolto, testo piu' grande, riprendi lettura)
  AdSense.jsx, AdSlot.jsx        Script AdSense su tutto il sito (non /admin) + unita' in-article opzionale (NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE)
  SafeImage.jsx                  Foto Unsplash assegnata (URL con wf=1) altrimenti copertina generata da lib/cover.js; ignora ogni altro image_url
  FavoriteButton.jsx, ShareButtons.jsx, ReadingTracker.jsx
  GAListener.jsx
  GoogleAnalytics.jsx            Script GA4, escluso sotto /admin (le visite admin non sporcano i dati)
  InsightsView.jsx               Parte visiva del pannello /admin/insights (incl. card "Fidelizzazione")
  AffiliateBox.jsx               Box "Prodotti utili" (client: evento GA4 affiliate_click)
  RelatedSection.jsx, Breadcrumb.jsx, ReadingProgress.jsx   Fidelizzazione in pagina articolo (correlati/piu' letti, breadcrumb, barra di lettura)
```

## Collection Firestore
- `posts` — articoli. Campi chiave: `title`, `title_lower`, `slug`, `content` (HTML), `category`
  (`Farmaco` | `Benessere` | `Problemi Frequenti` | `Salute`), `type` (`drug` | `blog`), `image_url`,
  `created_at`. Regole: lettura pubblica, scrittura solo admin autenticato o Admin SDK.
- `diagnoses` — storico diagnosi utente (`userEmail`, `symptoms`, `response`). Regole: utente legge/scrive solo le proprie.
- `favorites` — preferiti (`userEmail`, `postId`, `slug`, `title`, `category`). Doc ID: `{userEmail}_{postId}`.
- `reading_history` — proxy per interesse utente (view count per post, non tempo di lettura preciso).
- `daily_visitors` — non piu' usata (il contatore costava una funzione per visita e nessuno lo leggeva).
- `rate_limits` — contatori del controllo sintomi (impronta dell'IP che cambia ogni giorno) e biglietti di api/revalidate; pulizia dal cron.
- `analytics` — doc `insights`: snapshot della valutazione da GA4 (JSON in `report_json`, `schemaVersion`,
  `generated_at`). Cache di 12h; se GA4 non risponde si usa l'ultimo snapshot buono. Solo Admin SDK.
- `strategy` — doc `current`: parte qualitativa della strategia (brief editoriale, idee di titolo, farmaci da
  anticipare, titoli vincenti/perdenti come esempi). Ricostruita ogni 7 giorni nel giorno libero della route
  cron/content, o dal pannello insights. Solo Admin SDK. I post hanno anche `gen_mode` (`exploit`|`explore`).

## Variabili d'ambiente (Vercel)
Vedi `.env.example` per la lista completa. In sintesi:
- `NEXT_PUBLIC_FIREBASE_*` — config client Firebase (pubblica, non segreta)
- `FIREBASE_ADMIN_CLIENT_EMAIL` / `FIREBASE_ADMIN_PRIVATE_KEY` — service account, **mai committare**, usato solo server-side dai cron
- `GEMINI_API_KEY` — server-side, mai esposta al client
- `UNSPLASH_ACCESS_KEY` — Access Key dell'app Unsplash (foto articoli); senza, restano le copertine generate
- `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL` — opzionali, email degrada in silenzio se assenti
- `GA4_PROPERTY_ID` — ID numerico della PROPRIETA' GA4 (Analytics > Amministrazione > Impostazioni proprieta'),
  non l'ID stream ne' l'ID misurazione G-XXXX. Serve anche: Google Analytics Data API abilitata nel progetto GCP e
  `FIREBASE_ADMIN_CLIENT_EMAIL` aggiunto come Visualizzatore nella proprieta' GA4.
- `CRON_SECRET` — verificato dalle route `api/cron/*` e `api/revalidate` (`Authorization: Bearer`). I cron veri NON girano piu' su
  Vercel ne' su cron-job.org: vedi "Cron su GitHub Actions". Serve solo per l'uso manuale e per l'invalidazione immediata delle pagine.
- `TRANSLATE_ON_DEMAND_LANGS` — lingue tradotte alla prima richiesta (default `en`); le altre servono solo traduzioni gia' in cache

## Convenzioni codice
- Componenti in `app/` (App Router), client component solo dove serve interattivita'/auth (`'use client'`)
- Mai esporre chiavi API segrete lato client — solo in funzioni server-side (`app/api/*/route.js`), mai in `NEXT_PUBLIC_*`
- Query Firestore: evitare `where().orderBy()` su campi diversi (richiede indice composito manuale non
  creabile da qui) — filtrare e ordinare in memoria quando il volume dati lo consente
- Usa la semplicita': evita astrazioni premature, no over-engineering
- Prima di editare un file, leggilo con Read (necessario per Edit)
- Build di verifica (`npm run build`) prima di ogni commit che tocca codice server/route

## Bug ereditati dal vecchio sito (gia' risolti qui, da non reintrodurre)
- Il vecchio `cleanAIOutput` PHP (e la sua prima porta qui) cercava solo `<h2>` letterale e un fence
  ```` ```html ````: se Gemini rispondeva con un documento HTML completo o usava `<h1>`, restava HTML
  grezzo visibile in testa all'articolo. Ora `lib/cleanContent.js` estrae `<body>`, scarta preamboli,
  normalizza `<h1>`→`<h2>`.
- I cron benessere/problemi (`cron_daily2/3.php` originali) sceglievano un argomento a caso senza
  controllare se esisteva gia' un post con quel titolo, generando doppioni. `pickRandomTopic` in
  `lib/articleGenerator.js` ora controlla Firestore prima di generare.
- La mappa parole-chiave -> foto era troppo piccola (5-20 voci) per centinaia di articoli, causando
  immagini identiche su articoli diversi. `lib/imageGen.js` ora genera un'immagine univoca per titolo
  via pollinations.ai: SUPERATO (immagini AI finte), e poi anche il pool Unsplash (link rotti, foto ripetute e fuori tema,
  es. un barbiere per l'alluce valgo). Requisito TASSATIVO del proprietario: nessuna immagine uguale su articoli diversi e
  nessun articolo senza immagine => copertine generate da lib/cover.js. Non reintrodurre pool di foto ne' immagini AI;
  eventuali foto vere solo con fonte verificata e unica per articolo (es. API Unsplash con chiave) e con fallback a cover.js.
- `data-ad-slot="AUTO"` (AdSense) non e' mai stato un ID slot valido: rimosso, si usa Auto Ads
  (script scoped alla sola pagina articolo).

## Stato attuale (fedele al codice, luglio 2026)
1. ✅ Scaffold base (package.json, layout, Firebase client/admin)
2. ✅ Enciclopedia A-Z + pagina articolo singolo (JSON-LD, canonical, correlati, condivisione)
3. ✅ Diagnosi AI (Gemini server-side) + storico utente + preferiti + "Per Te"
4. ✅ Pannello Admin (solo `meazzini7@gmail.com`): generazione articoli, eliminazione per intervallo/selezione
5. ✅ Cron generazione automatica (1/giorno: farmaci nei giorni pari, benessere/problemi alternati nei giorni
   dispari - ridotto da 2/giorno su richiesta esplicita per contenere CPU/quota e dare priorità alla qualità
   sul volume) + email Resend
6. ✅ AdSense (Auto ads), GA4 (+ eventi custom: search, diagnosis_completed, favorite_added), ads.txt, privacy, sitemap.xml, robots.txt

7. ✅ Ciclo di apprendimento da GA4 (`lib/ga4.js`, `lib/insights.js`, `lib/strategy.js`): punteggio sulla PRIMA
   settimana di vita di ogni articolo (visite x (1 + min(secondi di lettura, 180)/60)), stati provvisorio/
   confrontabile (7-120 gg, solo se creato dopo il lancio del sito 13/07/2026)/datato, gruppi per tema, stile del
   titolo e categoria con shrinkage verso la media (K=3), peso = indice limitato a 0,4-2,5. L'apprendimento si attiva
   solo con >=6 articoli confrontabili e >=25 visite di prima settimana; sotto soglia tutto resta casuale. Quando e'
   attivo, il 75% delle generazioni (categoria + argomento) segue i pesi e riceve nel prompt il brief editoriale con
   titoli vincenti/perdenti; il 25% resta sempre casuale. `gen_mode` permette al pannello di misurare se la
   strategia batte il caso. Pannello riservato: `/admin/insights` (login Google admin, dati via API che verifica il
   JWT). Il traffico `/admin` e' escluso da GA.

Prossimi passi aperti: nessuna fase strutturale mancante: eventuali richieste sono miglioramenti
incrementali (i18n, performance, nuove feature) da trattare come task a se stanti.

## Regole di lavoro
- Testa sempre in locale (`npm run build`, e quando serve `npm run dev`/screenshot) prima di pushare
- Fai commit dopo ogni fase/fix completato, con messaggio chiaro sul "perche'"
- Il dominio wikifarma.it e' **gia' collegato a `main`** ed e' il sito live: ogni merge su `main` va in
  produzione. Verificare build pulita prima di mergere.
- Non committare mai chiavi private (service account, API key) — se usate temporaneamente per uno
  script di migrazione/patch dati, tenerle fuori dal repo (scratchpad) ed eliminarle a fine uso
- Quando la conversazione si allunga, ricorda all'utente di usare `/clear` o `/compact`

## Fidelizzazione (obiettivo: tenere i lettori sul portale)
- Pagina articolo (it e tradotte): breadcrumb + BreadcrumbList JSON-LD, tempo di lettura, barra di avanzamento, box "Leggi anche"
  inline a ~68% (`insertReadAlso` in `lib/content.js`), correlati pertinenti (`lib/related.js`), lista "I piu' letti"; home: "I piu' letti
  del momento". Niente elementi fissi/invadenti (AdSense).
- Le pagine tradotte linkano solo articoli gia' tradotti (altrimenti i crawler farebbero partire traduzioni in massa). Il pool inglese cresce
  nel giorno libero di `cron/content` con `translateNextPopular` (l'articolo piu' letto non ancora tradotto, 1 ogni 2 giorni).
- Misura: card "Fidelizzazione" in `/admin/insights` (pagine per sessione vs periodo precedente, pagine d'ingresso che trattengono/perdono).
  GA4 report `site` e `landing` in `lib/ga4.js`.

## Affiliazione Amazon (monetizzazione)
- Tracking ID `wikifarma7-21` (Amazon.it; lo Store ID paolomeazzini-21 raggruppa i tracking ID, il parametro `tag` usa il tracking ID; `AMAZON_TAG` in `lib/constants.js`, override con `NEXT_PUBLIC_AMAZON_TAG`). Box "Prodotti utili" in fondo
  agli articoli italiani (non nelle pagine tradotte), fino a 3 prodotti reali scelti per tema (`lib/affiliate.js`, ASIN da sostituire se un prodotto non e' piu' disponibile).
- Regole da rispettare: avviso di affiliazione nel box + footer + privacy; link con `rel="sponsored nofollow noopener noreferrer"`;
  NON mostrare prezzi Amazon senza PA-API; le foto solo tramite il widget ufficiale (ws-eu.amazon-adsystem.com, `ID=AsinImage`), mai scaricate/copiate; niente link nelle email. Sito di salute: solo prodotti da banco di uso comune
  (cura personale, dispositivi domestici, libri), mai farmaci/integratori con promesse; nessun box per temi sensibili (oncologia, suicidio,
  dipendenze...), salute sessuale, psiche, urologia/ginecologia, farmaci di classe non riconosciuta.
- Misura: evento GA4 `affiliate_click` (parametri item, theme, article) -> Eventi in GA4; vendite reali nel report Amazon Associates.

## In tendenza (/tendenza)
- Top 10 articoli (anche nuovi) per punteggio = letture x (1 + secondi medi di coinvolgimento/60, tetto 180) negli ultimi 14 giorni,
  soglia minima 3 letture (`trending` in `lib/insights.js`, snapshot schemaVersion 5). Nessuna selezione manuale.
- Aggiornamento automatico: i cron (`refreshInsightsIfOld`, dopo la generazione e nel giorno libero) tengono fresco lo snapshot GA4
  e invalidano `/tendenza`; la pagina e' ISR 1h, loader in Data Cache 3h (`getTrendingItems` in `lib/related.js`). Senza dati mostra
  gli ultimi articoli. `tendenza` e' in RESERVED_PATHS del middleware e nella sitemap.

## Foto Unsplash e manutenzione articoli
- Ogni articolo riceve una foto Unsplash UNICA (id mai ripetuto, controllato su tutti i post) scelta per scena in base al tema; se non c'e' foto
  o non si carica resta la copertina di `lib/cover.js`, quindi mai riquadri rotti ne' articoli senza immagine. Credito sotto l'immagine.
- Assegnazione: nuovi articoli dai cron (`assignPhotoToNewPost`), arretrato dal pannello admin (pulsante "ASSEGNA FOTO UNSPLASH", 30 per volta,
  si ferma da solo a quota esaurita; modalita' demo = 50 richieste/ora, si lancia piu' volte o si chiede l'approvazione "production" a Unsplash).
  Il "download tracking" richiesto da Unsplash parte dai cron (10 per esecuzione) e dal pulsante.
- Pannello admin > "Manutenzione articoli": CONTROLLA (report difetti, nessuna modifica), RIPARA AUTOMATICAMENTE (HTML grezzo, <h1>, preamboli AI,
  commenti WordPress, immagini AI inline, testo in markdown senza paragrafi/elenchi, caratteri rovinati, titoli con #1234, categoria mancante), RISCRIVI I ROTTI (testo vuoto/corto/troncato,
  3 per volta, mai sovrascrive con meno di 1000 caratteri). Doppioni di titolo e tag sbilanciati sono solo segnalati.

## Monetizzazione e SEO tecnico (novembre 2026)
- Dati di partenza (7 nov): ~160 sessioni/mese, AdSense ~0,16 EUR/30 gg (RPM impressioni 0,75-1,29 EUR), solo Auto ads. Per ~50 EUR/mese servono
  circa 4.000-6.000 sessioni/mese (traffico, non CPU, e' il collo di bottiglia): le leve sono indicizzazione, annunci ovunque e CMP (consenso).
- AdSense: script nel layout (tutte le pagine, anche tradotte/home/elenchi), escluso /admin. Per le pagine UE serve il messaggio di consenso
  (AdSense > Privacy e messaggistica > Normativa europea): senza, gli annunci sono limitati e l'RPM crolla.
- JSON-LD renderizzato lato server (non <Script afterInteractive>); robots consente /api/cover; metadata/canonical della home; immagini delle
  schede a 640 px (la principale dell'articolo e' eager/fetchpriority high).
- Onesta' dei contenuti: niente contatori gonfiati (la home mostra l'ultimo aggiornamento reale) e niente claim non verificabili come
  "Informazione Certificata" (sito YMYL: Google/AdSense penalizzano le promesse non dimostrabili).
- Generazione: con apprendimento attivo la categoria del giorno segue i pesi GA4 anche per i farmaci (`dailyCategory`); niente guide diverse
  sullo stesso soggetto (`subjectKey`); il pannello manutenzione segnala i soggetti doppi e riassegna le foto fuori tema (scene per parola chiave).

## Cron su GitHub Actions (da novembre 2026)
- Motivo: i cron consumavano ~52% della Fluid Active CPU di Vercel con ~160 sessioni/mese. Ora il lavoro (Gemini, Firestore, GA4, Unsplash,
  Resend) gira su GitHub Actions: `.github/workflows/cron.yml` -> `scripts/run-cron.mjs` (`npx tsx`, nessun argomento).
  La logica e' in `lib/cronRunners.js` (nessun import di Next); le route `api/cron/*` la richiamano solo per l'uso manuale.
- `runDaily`: 1 articolo al giorno garantito da `publishedToday` (secondo tentativo alle 09:43 UTC); se la categoria del giorno non ha argomenti
  liberi passa alle altre, poi manutenzione (strategia, GA4, traduzione, foto fuori tema, pulizia contatori). `concurrency` impedisce due run insieme.
- Il runner esce con codice 1 se un job fallisce o se mancano i secrets (la run diventa rossa e GitHub invia la mail). Non serve `CRON_SECRET` nei
  secrets: dopo la pubblicazione chiama `POST /api/revalidate` con un biglietto usa e getta e il sito si aggiorna subito.
- Secrets richiesti (Settings > Secrets and variables > Actions): FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY, NEXT_PUBLIC_FIREBASE_*
  (6), GEMINI_API_KEY, UNSPLASH_ACCESS_KEY, GA4_PROPERTY_ID, RESEND_API_KEY, ADMIN_NOTIFICATION_EMAIL; facoltativi FIREBASE_ADMIN_PROJECT_ID,
  NEXT_PUBLIC_SITE_URL, CRON_SECRET.
- Attenzione: GitHub disattiva i workflow pianificati dopo 60 giorni senza attivita' nel repository (repo pubblici): un commit ogni tanto basta.
- Consumo Vercel: sitemap ora legge solo i campi necessari (Admin SDK `select`); le traduzioni non si generano piu' alla richiesta per es/fr/de
  (solo en); pagine tradotte con ISR di 7 giorni.

## Dicembre 2026: versione 2
- Guasti trovati e risolti: nessun articolo dal 30/11 (Gemini sceglieva un modello vocale; lista farmaci esaurita); lettori italiani mandati a /en;
  pagine articolo MAI in cache (serve `generateStaticParams`, anche vuoto, altrimenti `revalidate` e' ignorato: non toglierlo); foto fallita prima
  dell'avvio di React = riquadro rotto (SafeImage controlla al montaggio); lettere A-Z che mostravano guide come fossero medicinali.
- Trasparenza (AI Act art. 50, sito YMYL): nota AI su ogni articolo, pagina /come-lavoriamo, link al foglio illustrativo AIFA nelle schede farmaco.
  Niente "diagnosi", "farmacista" o "triage" come promesse. Il controllo sintomi non da' mai dosi.
- Nuove pagine di primo livello: aggiungerle a RESERVED_PATHS in `proxy.js` e alla sitemap.
- Test: `npm test` (tests/lib.test.mjs, senza rete). Eseguirli insieme a `npm run build` prima di ogni push.

## Guide doppie (dicembre 2026)
- Regola: UN solo articolo per soggetto. `subjectKey`/`subjectName` (lib/subject.js) tolgono le formule ("La verita' su", "Quanto costa curare",
  ": cause, sintomi e rimedi", "(Aggiornato 2026)") e uniscono i sinonimi (`SAME`).
- Creazione: `freeTopics` scarta lo stesso soggetto; `pickNewTopic` (lib/cronRunners.js) chiede anche all'AI se la stessa domanda ha gia' risposta
  (lib/duplicates.js) e cambia argomento. Il pannello admin avvisa e chiede conferma (409 con `duplicate`).
- Unione (lib/merge.js): resta l'indirizzo piu' letto (GA4), testo scritto solo dagli originali, scartato se contiene dosi/prezzi/percentuali che non
  ci sono. Originali in `posts_archive`, vecchi indirizzi in `redirects/{slug}` -> 308 (lib/redirects.js). Mai per i medicinali.
- Il cron unisce un gruppo al giorno se ne ricompare. A mano: Actions > Cron WikiFarma > Run workflow > "elenca" / "unisci una" / "unisci tutte".
- Quota Firestore: 50.000 letture/giorno (piano gratuito, si azzera alle 09:00 italiane). Il 23/12/2026 le pubblicazioni ripetute l'hanno esaurita: ogni
  lettura dell'intero archivio passa da `loadCandidates` (lib/related.js, con `shareInFlight`), anche la sitemap. Mai pubblicare a quota esaurita: la
  cache delle pagine riparte da zero e gli articoli non visitati darebbero errore. Poche pubblicazioni al giorno, raggruppando le modifiche.
- Non cancellare `redirects` ne' `posts_archive` (accesso solo Admin SDK).
