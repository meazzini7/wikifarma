// Testi e metadati dei calcolatori (/strumenti). I calcoli sono in healthTools.js.
// `related`: parole cercate nei titoli per proporre gli articoli collegati.
export const TOOLS = [
  {
    id: 'calcolo-imc', product: 'peso e dimagrimento', icon: '⚖️', name: 'Calcolo IMC (BMI)', short: 'Indice di massa corporea e peso di riferimento',
    title: 'Calcolo IMC (BMI) online: peso ideale e tabella', description: 'Calcola gratis il tuo indice di massa corporea (IMC o BMI), scopri la fascia OMS e il peso di riferimento per la tua altezza.',
    intro: 'Inserisci peso e altezza: il risultato è immediato e resta sul tuo dispositivo.',
    faq: [
      ['Come si calcola l’IMC?', 'Si divide il peso in chili per l’altezza in metri al quadrato. Con 70 kg e 1,75 m: 70 ÷ (1,75 × 1,75) = 22,9.'],
      ['Quali sono le fasce?', 'Per gli adulti l’OMS considera sottopeso sotto 18,5, normopeso da 18,5 a 24,9, sovrappeso da 25 a 29,9 e obesità da 30 in su.'],
      ['Quando l’IMC inganna?', 'Non distingue muscoli e grasso: può essere fuorviante in chi è molto muscoloso, negli anziani e in gravidanza. Per bambini e ragazzi si usano tabelle diverse, per età e sesso.'],
    ],
    source: 'Fasce per adulti dell’Organizzazione Mondiale della Sanità.', related: /peso|dimagr|obesit|colesterolo|dieta|colazione|diabete/i,
  },
  {
    id: 'fabbisogno-calorico', icon: '🔥', name: 'Fabbisogno calorico', short: 'Quante calorie consumi in un giorno',
    title: 'Calcolo fabbisogno calorico giornaliero e metabolismo basale', description: 'Calcola metabolismo basale e calorie giornaliere in base a età, sesso, peso, altezza e attività fisica con la formula di Mifflin-St Jeor.',
    intro: 'Una stima di quante calorie servono per mantenere il tuo peso attuale.',
    faq: [
      ['Cos’è il metabolismo basale?', 'È l’energia che il corpo usa a riposo per le funzioni vitali: respirare, far battere il cuore, mantenere la temperatura.'],
      ['Quanto è preciso?', 'È una stima: tra una persona e l’altra ci possono essere differenze del 10% o più. Il peso osservato nelle settimane conta più del numero.'],
      ['Posso usarlo per una dieta?', 'Come punto di partenza sì, ma per dimagrire in modo sicuro, soprattutto con malattie o farmaci, rivolgiti a medico, dietologo o nutrizionista.'],
    ],
    source: 'Formula di Mifflin-St Jeor (1990) e coefficienti di attività di uso comune.', related: /peso|dimagr|dieta|colazione|proteine|zucchero|palestra|fibre/i,
  },
  {
    id: 'pressione-arteriosa', product: 'pressione alta', icon: '🩸', name: 'Valori della pressione', short: 'Capisci se massima e minima sono nella norma',
    title: 'Pressione arteriosa: valori normali e come leggerli', description: 'Inserisci massima e minima e scopri se la pressione è ottimale, normale, alta o bassa secondo la classificazione europea.',
    intro: 'Inserisci i due valori letti sul misuratore, dopo cinque minuti seduto e a riposo.',
    faq: [
      ['Qual è la pressione normale?', 'Sotto 130/85 mmHg è considerata normale, sotto 120/80 ottimale. Da 140/90 misurati dal medico si parla di ipertensione.'],
      ['Basta una misura?', 'No. La pressione cambia durante il giorno: si misura più volte, in giorni diversi, e la diagnosi spetta al medico.'],
      ['Come si misura bene a casa?', 'Seduto, schiena appoggiata, braccio all’altezza del cuore, bracciale della misura giusta, senza caffè o fumo nella mezz’ora prima. Fai due misure a distanza di un minuto.'],
    ],
    source: 'Classificazione della Società Europea dell’Ipertensione (ESH) per la misura in ambulatorio.', related: /pression|ipertens|cuore|infarto|colesterolo/i,
  },
  {
    id: 'data-del-parto', icon: '🤰', name: 'Data presunta del parto', short: 'Settimana di gravidanza e trimestre',
    title: 'Calcolo data del parto e settimane di gravidanza', description: 'Calcola la data presunta del parto, la settimana di gravidanza e il trimestre a partire dall’ultima mestruazione.',
    intro: 'Serve solo il primo giorno dell’ultima mestruazione.',
    faq: [
      ['Come si calcola?', 'Si aggiungono 280 giorni (40 settimane) al primo giorno dell’ultima mestruazione, correggendo se il ciclo non è di 28 giorni.'],
      ['Quanto è precisa?', 'Pochi bambini nascono proprio quel giorno: è normale partorire tra la 37ª e la 42ª settimana. L’ecografia del primo trimestre dà la datazione più affidabile.'],
      ['E con cicli irregolari?', 'Il calcolo può sbagliare di molto: fa fede l’ecografia.'],
    ],
    source: 'Regola di Naegele corretta per la durata del ciclo.', related: /gravidanz|post partum|mestru|nausea|ferro|acido folico/i,
  },
  {
    id: 'giorni-fertili', icon: '🌸', name: 'Giorni fertili', short: 'Ovulazione stimata e prossimo ciclo',
    title: 'Calcolo giorni fertili e ovulazione', description: 'Stima i giorni fertili, l’ovulazione e la data del prossimo ciclo a partire dall’ultima mestruazione.',
    intro: 'Una stima utile per chi cerca una gravidanza. Non è un metodo contraccettivo.',
    faq: [
      ['Quando avviene l’ovulazione?', 'In media circa 14 giorni prima della mestruazione successiva, non sempre al 14° giorno del ciclo.'],
      ['Quanto dura la finestra fertile?', 'Circa sei giorni: i cinque prima dell’ovulazione e il giorno stesso, perché gli spermatozoi possono sopravvivere alcuni giorni.'],
      ['Posso usarlo per evitare una gravidanza?', 'No. L’ovulazione può spostarsi da un mese all’altro: il calcolo non è affidabile come contraccettivo.'],
    ],
    source: 'Stima basata su una fase luteale media di 14 giorni.', related: /mestru|ovai|ovar|endometrios|cistite|candida|gravidanz/i,
  },
  {
    id: 'cicli-del-sonno', product: 'sonno', icon: '🌙', name: 'A che ora andare a letto', short: 'Orari in base ai cicli del sonno',
    title: 'Calcolatore del sonno: a che ora andare a letto', description: 'Scopri a che ora andare a dormire in base all’ora della sveglia e ai cicli del sonno di circa 90 minuti.',
    intro: 'Indica a che ora devi svegliarti: calcoliamo gli orari che lasciano completare i cicli.',
    faq: [
      ['Quanto dura un ciclo?', 'In media circa 90 minuti, ma varia da persona a persona e durante la notte: prendi gli orari come indicazione.'],
      ['Quante ore servono?', 'Per la maggior parte degli adulti almeno 7 ore a notte.'],
      ['E se non riesco a dormire?', 'Se l’insonnia dura più di qualche settimana o pesa sulle giornate, parlane con il medico: esistono terapie efficaci anche senza farmaci.'],
    ],
    source: 'Medie sulla durata dei cicli; almeno 7 ore per gli adulti secondo le società scientifiche del sonno (AASM).', related: /sonno|dormi|insonnia|melatonina|russare/i,
  },
  {
    id: 'quanta-acqua-bere', product: 'acqua', icon: '💧', name: 'Quanta acqua bere', short: 'Litri e bicchieri al giorno',
    title: 'Quanta acqua bere al giorno: calcolo in litri e bicchieri', description: 'Scopri quanta acqua bere ogni giorno secondo i valori di riferimento europei EFSA, anche in gravidanza e allattamento.',
    intro: 'Valori di riferimento per adulti sani, con clima e attività moderati.',
    faq: [
      ['Devo bere proprio due litri?', 'Il valore europeo comprende anche l’acqua dei cibi, che copre circa un quinto del totale. Con frutta e verdura abbondanti puoi bere un po’ meno.'],
      ['Quando serve di più?', 'Con caldo, sport, febbre, vomito o diarrea.'],
      ['Chi deve fare attenzione?', 'Chi ha insufficienza cardiaca o renale può dover limitare i liquidi: vale l’indicazione del medico.'],
    ],
    source: 'Valori di assunzione adeguata EFSA (2010).', related: /acqua|cistite|caldo|estat|renal|disidrat/i,
  },
  {
    id: 'rapporto-vita-altezza', icon: '📏', name: 'Rapporto vita-altezza', short: 'Il grasso addominale conta più del peso',
    title: 'Rapporto vita-altezza: calcolo e valori di riferimento', description: 'Calcola il rapporto tra girovita e altezza, un indicatore semplice del grasso addominale e del rischio cardiovascolare.',
    intro: 'Misura il girovita a metà tra l’ultima costola e l’osso del bacino, dopo aver espirato.',
    faq: [
      ['Qual è il valore giusto?', 'La regola pratica: il girovita dovrebbe restare sotto la metà dell’altezza (rapporto sotto 0,5).'],
      ['Perché conta?', 'Il grasso intorno agli organi addominali è legato a diabete e malattie del cuore più del peso totale.'],
      ['Sostituisce l’IMC?', 'Lo completa: insieme danno un quadro più chiaro.'],
    ],
    source: 'Soglie indicate dal National Institute for Health and Care Excellence (NICE).', related: /peso|cuore|colesterolo|diabete|fegato|sedentar/i,
  },
];

export const toolById = (id) => TOOLS.find((t) => t.id === id) || null;
