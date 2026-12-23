import CategoryIndex from '@/components/CategoryIndex';
import { getCatalog } from '@/lib/related';

export const revalidate = 3600;

export const metadata = {
  title: 'Benessere: alimentazione, sonno, movimento e prevenzione | WikiFarma',
  description: 'Tutte le guide di WikiFarma su alimentazione, sonno, movimento, pelle e prevenzione, divise per tema.',
  alternates: { canonical: '/wellness' },
};

export default async function WellnessPage() {
  const items = (await getCatalog()).filter((p) => p.category !== 'Farmaco' && p.category !== 'Problemi Frequenti');
  return (
    <CategoryIndex
      title="Benessere"
      intro="Alimentazione, sonno, movimento e prevenzione: scegli un tema o parti dalle ultime uscite."
      items={items}
    />
  );
}
