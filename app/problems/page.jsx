import CategoryIndex from '@/components/CategoryIndex';
import { getCatalog } from '@/lib/related';

export const revalidate = 3600;

export const metadata = {
  title: 'Problemi di salute frequenti: cause, rimedi e costi | WikiFarma',
  description: 'Guide pratiche sui disturbi più comuni: cause, cosa fare, quando andare dal medico e quanto costano le cure in Italia.',
  alternates: { canonical: '/problems' },
};

export default async function ProblemsPage() {
  const items = (await getCatalog()).filter((p) => p.category === 'Problemi Frequenti');
  return (
    <CategoryIndex
      title="Problemi e rimedi"
      intro="Cause, cosa fare, quando andare dal medico e quanto costano le cure: le guide sui disturbi più comuni."
      items={items}
    />
  );
}
