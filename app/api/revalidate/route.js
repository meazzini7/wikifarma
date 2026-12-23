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
  const slugs = (Array.isArray(body.slugs) ? body.slugs : [body.slug])
    .filter((s) => typeof s === 'string' && /^[a-z0-9-]{1,300}$/.test(s))
    .slice(0, 300);
  revalidateAfterPublish({ slugs });
  return NextResponse.json({ ok: true, pages: slugs.length });
}
