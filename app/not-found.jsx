import Link from 'next/link';
import SearchBox from '@/components/SearchBox';

export const metadata = { title: 'Pagina non trovata | WikiFarma', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="section-home message-page">
      <h1>Questa pagina non c’è</h1>
      <p>L’articolo potrebbe essere stato spostato o tolto. Prova a cercarlo:</p>
      <SearchBox />
      <p>
        Oppure vai a <Link href="/encyclopedia/A">Medicinali A-Z</Link>, <Link href="/problems">Problemi e rimedi</Link> o{' '}
        <Link href="/tendenza">In tendenza</Link>.
      </p>
    </div>
  );
}
