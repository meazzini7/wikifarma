import { NextResponse } from 'next/server';

const SUPPORTED_LANGS = ['en', 'es', 'fr', 'de'];

// Top-level single-segment paths that are never article slugs - never
// redirect these regardless of browser language.
const RESERVED_PATHS = new Set([
  'encyclopedia', 'wellness', 'problems', 'diagnosis', 'profile', 'per-te',
  'admin', 'tendenza', 'privacy', 'contact', 'strumenti', 'cerca', 'come-lavoriamo', 'ads.txt', 'sitemap.xml', 'robots.txt',
  'icon.svg', 'favicon.ico', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  ...SUPPORTED_LANGS,
]);

// Stesse lingue di lib/translate.js (ON_DEMAND_LANGS): reindirizzare verso una
// lingua senza traduzione in cache porterebbe solo a un secondo rimbalzo.
const ON_DEMAND_LANGS = (process.env.TRANSLATE_ON_DEMAND_LANGS || 'en').split(',').map((l) => l.trim());

const BOT_UA_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|preview/i;

export function preferredLanguage(header) {
  const langs = String(header || '')
    .toLowerCase()
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((x) => x.trim()).find((x) => x.startsWith('q='));
      return { lang: tag.split('-')[0], q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((x) => x.lang && x.q > 0);
  // sort stabile: a parita' di q resta l'ordine del browser
  return langs.sort((a, b) => b.q - a.q)[0]?.lang || 'it';
}

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const segments = pathname.split('/').filter(Boolean);

  // Only single-segment paths look like Italian article slugs at the root.
  if (segments.length !== 1) return NextResponse.next();

  const slug = segments[0];
  if (RESERVED_PATHS.has(slug)) return NextResponse.next();

  // Never redirect crawlers/bots - they must always see the canonical
  // Italian page directly; language variants are discovered via hreflang.
  const userAgent = request.headers.get('user-agent') || '';
  if (BOT_UA_RE.test(userAgent)) return NextResponse.next();

  // Respect a previously stored choice (including "stay in Italian") so we
  // only ever redirect once per browser, not on every visit.
  if (request.cookies.get('wf_lang')) return NextResponse.next();

  // Conta SOLO la lingua preferita (la prima dell'elenco, per "q"). Un browser
  // italiano manda "it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7": cercare "en" ovunque
  // nella stringa mandava i lettori italiani sulla versione inglese.
  const preferred = preferredLanguage(request.headers.get('accept-language'));
  if (!SUPPORTED_LANGS.includes(preferred) || !ON_DEMAND_LANGS.includes(preferred)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${preferred}/${slug}`;
  const response = NextResponse.redirect(url);
  response.cookies.set('wf_lang', preferred, { maxAge: 60 * 60 * 24 * 365, path: '/' });
  return response;
}

export const config = {
  // Solo percorsi di un segmento senza estensione: home, elenchi annidati, file e
  // API non passano di qui (meno invocazioni).
  matcher: ['/((?!_next|api)[^/.]+)'],
};
