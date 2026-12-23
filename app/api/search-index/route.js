import { getCatalog } from '@/lib/related';

// Statica con rigenerazione oraria: la serve la CDN, nessuna funzione per ricerca.
export const dynamic = 'force-static';
export const revalidate = 3600;

export async function GET() {
  const items = await getCatalog();
  return Response.json(items.map((c) => [c.slug, c.title, c.category, c.excerpt.slice(0, 110)]));
}
