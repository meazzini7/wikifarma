// Runner dei cron per GitHub Actions: esegue la logica dei cron direttamente
// qui (nessuna chiamata agli endpoint Vercel, altrimenti la CPU la pagherebbe
// comunque Vercel).
//
// Uso:  npx tsx scripts/run-cron.mjs
// Stampa l'esito in JSON; exit 0 se tutto ok (o articolo di oggi gia' uscito), 1
// se non ha pubblicato nulla o manca la configurazione: GitHub segna la run in
// rosso e ti avvisa.
// Import dinamici con interop: i file di lib/ non hanno "type": "module", quindi
// a seconda della versione di Node/tsx gli export con nome arrivano come export
// ESM oppure dentro `default`. Cosi' il runner funziona su Node 20 e 22.
const load = async (path) => {
  const mod = await import(path);
  return { ...(mod.default && typeof mod.default === 'object' ? mod.default : {}), ...mod };
};
const { runDaily } = await load('../lib/cronRunners.js');
const { SITE_URL } = await load('../lib/constants.js');

// Facoltativo: dice al sito di rigenerare subito home/elenchi/sitemap e la
// pagina nuova. Senza CRON_SECRET si salta e le pagine si aggiornano da sole
// con l'ISR (1 ora per home ed elenchi).
async function notifySite(slug) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return { revalidated: false, reason: 'CRON_SECRET assente: aggiornamento via ISR' };
  try {
    const res = await fetch(`${SITE_URL}/api/revalidate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    return { revalidated: res.ok, http: res.status };
  } catch (err) {
    return { revalidated: false, reason: err.message };
  }
}

const started = Date.now();
let report;
try {
  const { status, body } = await runDaily();
  report = { ok: status < 400 && !body.configError, status, ...body };
  if (body.created) report.site = await notifySite(body.slug);
} catch (err) {
  report = { ok: false, error: err.message || String(err) };
}
report.seconds = Math.round((Date.now() - started) / 1000);

console.log(JSON.stringify(report, null, 2));
// exit esplicito: il client Firestore lascia connessioni aperte e il processo non terminerebbe da solo.
process.exit(report.ok ? 0 : 1);
