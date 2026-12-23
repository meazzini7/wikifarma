import { getCatalog } from '@/lib/related';

// Elenco leggero (titolo, categoria, tema, foto) per "Per te", cosi' il browser
// non scarica i testi completi degli articoli da Firestore.
export const dynamic = 'force-static';
export const revalidate = 3600;

export async function GET() {
  const items = await getCatalog();
  return Response.json(items.map(({ slug, title, category, theme, image_url }) => ({ slug, title, category, theme, image_url })));
}
