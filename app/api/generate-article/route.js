import { NextResponse } from 'next/server';
import { callGemini, isGeminiConfigured } from '@/lib/gemini';
import { requireAdmin } from '@/lib/verifyAdmin';
import { buildAdminBlogPrompt, buildDrugPrompt } from '@/lib/prompts';
import { cleanGeneratedContent } from '@/lib/cleanContent';
import { freeTopics, getExistingTitlesLower } from '@/lib/articleGenerator';
import { alreadyCovered } from '@/lib/duplicates';
import { subjectKey } from '@/lib/subject';

export const maxDuration = 60;

export async function POST(request) {
  const isAdmin = await requireAdmin(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Non autorizzato.' }, { status: 403 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY non configurata su Vercel.' },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const topic = (body.topic || '').trim();
  const type = body.type === 'blog' ? 'blog' : 'drug';
  const category = type === 'drug' ? 'Farmaco' : 'Salute';

  if (!topic) {
    return NextResponse.json({ error: 'Titolo mancante.' }, { status: 400 });
  }

  // Mai una seconda guida sullo stesso argomento, salvo conferma dell'admin.
  if (!body.force) {
    const existing = await getExistingTitlesLower().catch(() => null);
    if (existing) {
      const same = freeTopics([topic], existing).length
        ? type === 'blog' && (await alreadyCovered(topic, existing))
        : [...existing].find((t) => t === topic.toLowerCase() || subjectKey(t) === subjectKey(topic));
      if (same) return NextResponse.json({ error: `Esiste già un articolo su questo argomento: "${same}".`, duplicate: same }, { status: 409 });
    }
  }

  try {
    const prompt = type === 'drug' ? buildDrugPrompt(topic) : buildAdminBlogPrompt(topic);
    const raw = await callGemini(prompt, { tier: 'fast', deadlineMs: 45000 });
    if (!raw) {
      return NextResponse.json({ error: 'Risposta AI vuota.' }, { status: 502 });
    }
    const content = cleanGeneratedContent(raw);
    return NextResponse.json({ content, image_url: null });
  } catch {
    return NextResponse.json({ error: 'Errore del servizio AI.' }, { status: 500 });
  }
}
