import Link from 'next/link';
import { categoryHref, categoryLabel } from '@/lib/categories';

export default function Breadcrumb({ category, title }) {
  return (
    <nav className="breadcrumb" aria-label="Percorso">
      <Link href="/">Home</Link>
      <span aria-hidden="true">›</span>
      <Link href={categoryHref(category, title)}>{categoryLabel(category)}</Link>
    </nav>
  );
}
