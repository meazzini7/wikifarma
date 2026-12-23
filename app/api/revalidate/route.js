import { NextResponse } from 'next/server';
import { revalidateAfterPublish } from '@/lib/revalidateSite';
import { isAuthorizedCron } from '@/lib/cronAuth';
import { redeemTicket } from '@/lib/revalidateTicket';

// Chiamata dal runner di GitHub Actions dopo la pubblicazione di un articolo:
// invalida SOLO home, elenchi, sitemap e la pagina nuova. Costa una richiesta
// minima. Autorizzazione: biglietto usa e getta (lib/revalidateTicket.js) oppure
// CRON_SECRET, se configurato.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const allowed = isAuthorizedCron(request) || (await redeemTicket(body?.ticket).catch(() => false));
  if (!allowed) return NextResponse.json({ error: 'Non autorizzato.' }, { status: 401 });
  const slug = typeof body.slug === 'string' && /^[a-z0-9-]{1,200}$/.test(body.slug) ? body.slug : undefined;
  revalidateAfterPublish({ slug });
  return NextResponse.json({ ok: true, slug: slug || null });
}
