// Nomi e pagine elenco delle categorie (puro: usato da server e browser).
const LABELS = {
  Farmaco: 'Medicinali A-Z',
  Benessere: 'Benessere',
  'Problemi Frequenti': 'Problemi e rimedi',
  Salute: 'Benessere',
};

const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export const letterOf = (title = '') => plain(title).charAt(0).toUpperCase();

// Pagina elenco a cui appartiene l'articolo (i farmaci stanno nella pagina
// della lettera iniziale; gli articoli "Salute" nell'elenco Benessere).
export function categoryHref(category, title = '') {
  if (category === 'Farmaco') {
    const letter = letterOf(title);
    return `/encyclopedia/${/[A-Z]/.test(letter) ? letter : 'A'}`;
  }
  if (category === 'Problemi Frequenti') return '/problems';
  return '/wellness';
}

export const categoryLabel = (category) => LABELS[category] || 'Benessere';
