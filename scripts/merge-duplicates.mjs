// Unione delle guide doppie (lib/merge.js), da GitHub Actions:
//   npx tsx scripts/merge-duplicates.mjs          -> elenco, non modifica nulla
//   npx tsx scripts/merge-duplicates.mjs unisci   -> unisce tutti i gruppi
//   npx tsx scripts/merge-duplicates.mjs unisci 1 -> solo il primo
const load = async (path) => {
  const mod = await import(path);
  return { ...(mod.default && typeof mod.default === 'object' ? mod.default : {}), ...mod };
};
const { loadGroups, mergeDuplicates } = await load('../lib/merge.js');
const { notifySite } = await load('../lib/notifySite.js');
const { getInsights } = await load('../lib/insights.js');

let code = 0;
try {
  if (process.argv[2] !== 'unisci') {
    const { groups, views } = await loadGroups();
    const show = (p) => `${p.title} [${views[p.slug] || 0} visite] /${p.slug}`;
    groups.forEach((g) => console.log(`\n${g.title}\n  RESTA  ${show(g.keep)}\n${g.drop.map((p) => `  UNITA  ${show(p)}`).join('\n')}`));
    console.log(`\n${groups.length} gruppi, ${groups.reduce((n, g) => n + g.drop.length, 0)} articoli da assorbire.`);
  } else {
    const out = await mergeDuplicates({ limit: Number(process.argv[3]) || 100, parallel: 3, deadlineMs: 420000 });
    // Classifiche e "piu' letti" senza gli articoli assorbiti.
    if (out.merged.length) {
      await getInsights({ force: true });
      out.site = await notifySite({ slugs: out.slugs });
    }
    console.log(JSON.stringify(out, null, 2));
    if (out.failed.length) code = 1;
  }
} catch (err) {
  console.error('Unione non riuscita:', err);
  code = 1;
}
process.exit(code);
