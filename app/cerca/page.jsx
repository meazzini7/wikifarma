import { Suspense } from 'react';
import SearchResults from '@/components/SearchResults';

export const metadata = {
  title: 'Cerca | WikiFarma',
  description: 'Cerca tra medicinali, disturbi, guide di benessere e calcolatori di WikiFarma.',
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <div className="section-home">
      <header className="page-head">
        <h1>Cerca su WikiFarma</h1>
      </header>
      <Suspense fallback={null}>
        <SearchResults />
      </Suspense>
    </div>
  );
}
