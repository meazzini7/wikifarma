// "Soggetto" di un titolo: il titolo senza gli abbellimenti usati dai cron
// ("La verita' su", "Guida completa a", "(Guida 2026)", "#1234"...). Serve a non
// pubblicare piu' guide sullo stesso argomento con titoli solo diversi
// (es. "La verita' su Collagene" e "Tutto quello che devi sapere su Collagene").
const PREFIXES = [
  'la verita su', 'tutto quello che devi sapere su', 'guida completa a', 'guida completa al', 'i rischi di', 'i benefici nascosti di',
  'i benefici del', 'i benefici della', 'i benefici di', 'i benefici dei', 'i benefici delle', 'i benefici dello', "i benefici dell'",
  'quanto costa curare', 'rimedi definitivi per', 'tutto su', 'rischi e benefici di', 'migliori trattamenti per',
];

export function subjectKey(title = '') {
  let t = String(title)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(\s*guida\s+\d{4}\s*\)/g, '')
    .replace(/#\d+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (const p of PREFIXES) {
    if (t.startsWith(`${p} `)) {
      t = t.slice(p.length + 1).trim();
      break;
    }
  }
  return t;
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
    .replace(/^Rimedi definitivi per /i, 'Rimedi e cure per ');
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
