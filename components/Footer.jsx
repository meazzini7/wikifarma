import Link from 'next/link';
import { TOOLS } from '@/lib/toolsCatalog';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <p className="footer-logo">WikiFarma</p>
          <p>Informazioni di base su medicinali, disturbi comuni e benessere. Non sostituiscono il medico. In emergenza chiama il 112.</p>
        </div>
        <div>
          <p className="footer-title">Leggi</p>
          <Link href="/encyclopedia/A">Medicinali A-Z</Link>
          <Link href="/problems">Problemi e rimedi</Link>
          <Link href="/wellness">Benessere</Link>
          <Link href="/tendenza">In tendenza</Link>
        </div>
        <div>
          <p className="footer-title">Calcola</p>
          {TOOLS.slice(0, 5).map((t) => (
            <Link key={t.id} href={`/strumenti/${t.id}`}>{t.name}</Link>
          ))}
          <Link href="/strumenti">Tutti i calcolatori</Link>
        </div>
        <div>
          <p className="footer-title">WikiFarma</p>
          <Link href="/come-lavoriamo">Come lavoriamo</Link>
          <Link href="/contact">Contatti</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
      </div>
      <p className="footer-note">
        In qualità di Affiliato Amazon, WikiFarma riceve un guadagno dagli acquisti idonei. © {new Date().getFullYear()} WikiFarma
      </p>
    </footer>
  );
}
