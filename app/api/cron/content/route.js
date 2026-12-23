import { NextResponse } from 'next/server';
import { revalidateAfterPublish } from '@/lib/revalidateSite';
import { isAuthorizedCron } from '@/lib/cronAuth';
import { runDaily } from '@/lib/cronRunners';

export const maxDuration = 60;

// RISERVA del cron vero, che gira su GitHub Actions (scripts/run-cron.mjs):
// se l'articolo di oggi e' gia' uscito risponde subito senza fare nulla,
// altrimenti lo genera qui. Le due route (drugs, content) sono equivalenti e
// restano entrambe perche' sono gli indirizzi configurati su cron-job.org.
export async function GET(request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: 'Non autorizzato.' }, { status: 401 });
  }
  const { status, body } = await runDaily({ maintenance: false, deadlineMs: 45000 });
  if (body.created) revalidateAfterPublish(body);
  return NextResponse.json(body, { status });
}
