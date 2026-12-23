import ForYou from '@/components/ForYou';

export const metadata = {
  title: 'Per te | WikiFarma',
  description: 'Articoli scelti in base alle tue letture.',
  robots: { index: false, follow: true },
};

export default function ForYouPage() {
  return <ForYou />;
}
