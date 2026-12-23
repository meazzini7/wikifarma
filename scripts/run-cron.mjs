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
const { notifySite } = await load('../lib/notifySite.js');

const started = Date.now();
let report;
try {
  const { status, body } = await runDaily();
  report = { ok: status < 400 && !body.configError, status, ...body };
  const slugs = [body.slug, ...(body.maintenance?.merged?.slugs || [])].filter(Boolean);
  if (slugs.length) report.site = await notifySite({ slugs });
} catch (err) {
  report = { ok: false, error: err.message || String(err) };
}
report.seconds = Math.round((Date.now() - started) / 1000);

console.log(JSON.stringify(report, null, 2));
// exit esplicito: il client Firestore lascia connessioni aperte e il processo non terminerebbe da solo.
process.exit(report.ok ? 0 : 1);
