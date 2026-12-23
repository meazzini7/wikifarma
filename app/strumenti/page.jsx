import Link from 'next/link';
import { TOOLS } from '@/lib/toolsCatalog';

export const metadata = {
  title: 'Calcolatori per la salute gratuiti | WikiFarma',
  description: 'Calcola gratis IMC, calorie, pressione, data del parto, giorni fertili, ore di sonno e acqua da bere. Nessuna registrazione.',
  alternates: { canonical: '/strumenti' },
};

export default function ToolsPage() {
  return (
    <div className="section-home">
      <header className="page-head">
        <h1>Calcolatori per la salute</h1>
        <p>Gratuiti e senza registrazione. I dati che inserisci restano sul tuo dispositivo.</p>
      </header>
      <div className="tool-grid">
        {TOOLS.map((t) => (
          <Link key={t.id} href={`/strumenti/${t.id}`} className="tool-card">
            <span aria-hidden="true">{t.icon}</span>
            <b>{t.name}</b>
            <small>{t.short}</small>
          </Link>
        ))}
      </div>
    </div>
  );
}
