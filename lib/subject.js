// "Soggetto" di un titolo: di cosa parla, tolte le formule attorno ("La verita'
// su", "Quanto costa curare", "(Guida 2026)", ": cause, sintomi e rimedi"...).
// Due titoli con lo stesso soggetto sono la stessa guida: serve a non pubblicare
// doppioni (lib/articleGenerator.js) e a unire quelli gia' usciti (lib/merge.js).
const SU = "(?:su|sul|sullo|sulla|sui|sugli|sulle)";
const DI = "(?:di|del|dello|della|dei|degli|delle)";
const LEAD_RE = new RegExp(
  `^(?:(?:la verit(?:à|a'?)|tutto(?: quello che devi sapere)?|cosa sapere) (?:${SU} |sull'\\s*)` +
    "|guida completa (?:(?:a|al|allo|alla|ai|agli|alle) |all'\\s*)" +
    `|(?:rischi e benefici|i rischi|i benefici(?: nascosti| incredibili)?) (?:${DI} |dell'\\s*)` +
    '|quanto costa curare |rimedi (?:definitivi|e cure) per |migliori trattamenti per )',
  'i'
);
const ARTICLE_RE = /^(?:(?:il|lo|la|i|gli|le) (?=\S)|l['’]\s*(?=\S))/i;
// ": cause, sintomi e rimedi naturali": solo parole generiche dopo i due punti.
const TAIL_WORD =
  'caus[ae]|sintom[io]|rimed[io]|cur[ae]|cost[io]|farmac[io]|benefici|risch[io]|carenza|consigli|trattament[io]|prevenzione|integratori|miglior[ie]|natural[ie]|efficac[ie]|proprieta|proprietà|da usare';
const TAIL_RE = new RegExp(`\\s*:\\s*(?:(?:${TAIL_WORD})(?:\\s*,\\s*|\\s+e\\s+|\\s+|$))+$`, 'i');
// Nomi diversi della stessa cosa.
const SAME = { 'pressione alta': 'ipertensione', 'ipertensione arteriosa': 'ipertensione', ipercolesterolemia: 'colesterolo alto', 'diabete di tipo 2': 'diabete tipo 2' };

// Il soggetto con le maiuscole originali ("la Sinusite" -> "Sinusite").
export function subjectName(title = '') {
  const t = displayTitle(title).replace(TAIL_RE, '').trim();
  const lead = t.match(LEAD_RE);
  // L'articolo si toglie solo dopo una formula: "Le malattie invernali" resta intero.
  return lead ? t.slice(lead[0].length).replace(ARTICLE_RE, '').trim() : t;
}

export function subjectKey(title = '') {
  const k = subjectName(title)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/’/g, "'")
    .replace(/[?!.\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return SAME[k] || k;
}

const CONTRACTIONS = [
  [/\b(di|su|a|da|in) (il|lo|la|i|gli|le) (?=\S)/gi, true],
  [/\b(di|su|a|da|in) l'(?=\S)/gi, false],
];
const JOINED = {
  di: { il: 'del', lo: 'dello', la: 'della', i: 'dei', gli: 'degli', le: 'delle', l: "dell'" },
  su: { il: 'sul', lo: 'sullo', la: 'sulla', i: 'sui', gli: 'sugli', le: 'sulle', l: "sull'" },
  a: { il: 'al', lo: 'allo', la: 'alla', i: 'ai', gli: 'agli', le: 'alle', l: "all'" },
  da: { il: 'dal', lo: 'dallo', la: 'dalla', i: 'dai', gli: 'dagli', le: 'dalle', l: "dall'" },
  in: { il: 'nel', lo: 'nello', la: 'nella', i: 'nei', gli: 'negli', le: 'nelle', l: "nell'" },
};

// Titolo mostrato ai lettori. I vecchi modelli di titolo incollavano i pezzi
// ("Rischi e benefici di la Gotta", "Tutto su il Colesterolo alto") e
// promettevano "rimedi definitivi" per malattie croniche: qui si correggono in
// visualizzazione, senza toccare slug ne' database. "(Guida 2026)" sparisce
// perche' l'anno invecchia mentre il testo resta quello.
export function displayTitle(title = '') {
  let t = String(title)
    .replace(/\s*#\d{3,6}\s*$/, '')
    .replace(/\s*\((?:(?:guida|guide|guía|guia|leitfaden|ratgeber|anleitung|aggiornat[oa]|updated)\s*)?20\d\d(?:\s*(?:guida|guide|guía|guia|leitfaden|ratgeber))?\)/gi, '')
    .replace(/^Rischi e benefici di (?=(il|lo|la|i|gli|le) |l')/i, 'Cosa sapere su ')
    .replace(/^Rimedi definitivi per /i, 'Rimedi e cure per ')
    .replace(/^Definitive remed(?:y|ies) for /i, 'Remedies and treatments for ');
  // Solo per i titoli composti dai vecchi modelli: altrove "di la" non compare.
  if (/^(cosa sapere su|tutto su|tutto quello che devi sapere su|guida completa a|la verit. su) /i.test(t)) {
    CONTRACTIONS.forEach(([re, spaced]) => {
      t = t.replace(re, (m, prep, art) => {
        const joined = JOINED[prep.toLowerCase()][spaced ? art.toLowerCase() : 'l'];
        return joined + (spaced ? ' ' : '');
      });
    });
  }
  return t.replace(/\s+/g, ' ').trim() || String(title);
}
