import test from 'node:test';
import assert from 'node:assert/strict';

// Stesso interop di scripts/run-cron.mjs (lib/ non ha "type": "module").
const load = async (p) => {
  const m = await import(p);
  return { ...(m.default && typeof m.default === 'object' ? m.default : {}), ...m };
};

test('Gemini: mai modelli vocali, immagine o anteprima', async () => {
  const { rankTextModels } = await load('../lib/gemini.js');
  const mk = (n) => ({ name: `models/${n}`, supportedGenerationMethods: ['generateContent'] });
  const list = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-flash-image', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash'].map(mk);
  assert.equal(rankTextModels(list)[0], 'gemini-3.8-flash');
  assert.equal(rankTextModels(list, 'fast')[0], 'gemini-3.5-flash-lite');
  assert.ok(!rankTextModels([...list, mk('gemini-2.5-pro')]).includes('gemini-2.5-pro'));
  assert.ok(rankTextModels(list).every((n) => !/tts|image|preview/.test(n)));
  assert.deepEqual(rankTextModels([mk('gemini-2.5-flash-preview-tts')]), []);
});

test('Lingua: un browser italiano resta in italiano', async () => {
  const { preferredLanguage } = await load('../proxy.js');
  assert.equal(preferredLanguage('it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7'), 'it');
  assert.equal(preferredLanguage('en-US,en;q=0.9,it;q=0.5'), 'en');
  assert.equal(preferredLanguage(null), 'it');
});

test('Titoli: grammatica, anno e promesse', async () => {
  const { displayTitle, subjectKey } = await load('../lib/subject.js');
  assert.equal(displayTitle('Rischi e benefici di la Gotta (Guida 2026)'), 'Cosa sapere sulla Gotta');
  assert.equal(displayTitle("Rimedi definitivi per l'Otite media (Guida 2026)"), "Rimedi e cure per l'Otite media");
  assert.equal(displayTitle('Tutto su il Glaucoma (Aggiornato 2026)'), 'Tutto sul Glaucoma');
  assert.equal(displayTitle('Tutto su il Colesterolo alto (Guida 2026)'), 'Tutto sul Colesterolo alto');
  assert.equal(displayTitle('Cataracts: when to operate (2026 Guide)'), 'Cataracts: when to operate');
  assert.equal(displayTitle('Definitive Remedies for Sinusitis (2026 Guide)'), 'Remedies and treatments for Sinusitis');
  assert.equal(displayTitle('Bentelan 1mg'), 'Bentelan 1mg');
  assert.equal(subjectKey('Tutto su la Gotta (Guida 2026)'), subjectKey('Quanto costa curare la Gotta (Guida 2027)'));
});

test('Argomenti: nessun doppione, nemmeno con formule diverse', async () => {
  const { freeTopics, isPublishable } = await load('../lib/articleGenerator.js');
  const { DRUG_TOPICS, WELLNESS_TOPICS, PROBLEMS_TOPICS } = await load('../lib/cronTopics.js');
  const existing = new Set(['la verità su miso (guida 2026)', 'aulin']);
  assert.deepEqual(freeTopics(['Guida completa a Miso', 'Aulin', 'Creatina'], existing), ['Creatina']);
  for (const list of [DRUG_TOPICS, WELLNESS_TOPICS, PROBLEMS_TOPICS]) assert.equal(new Set(list.map((t) => t.toLowerCase())).size, list.length);
  assert.equal(isPublishable('<h2>a</h2><p>corto</p>'), false);
});

test('Soggetto: stesse guide riconosciute, domande diverse no', async () => {
  const { subjectKey } = await load('../lib/subject.js');
  const same = (...t) => assert.equal(new Set(t.map(subjectKey)).size, 1, t.join(' | '));
  same('Rischi e benefici di la Sinusite (Guida 2026)', 'Tutto su la Sinusite', 'Quanto costa curare la Sinusite', 'Rimedi definitivi per la Sinusite', 'Sinusite: sintomi, cure e costi');
  same("Tutto su l'Ipertensione", 'Pressione Alta: Cause, Sintomi e Rimedi Naturali', "Migliori trattamenti per l'Ipertensione");
  same('La verità su Orzo', 'I rischi di Orzo', 'Orzo: benefici, rischi e consigli');
  same('Faccette dentali: ne vale la pena?', 'Faccette dentali: ne vale la pena? (Aggiornato 2026)');
  const diff = ['Glaucoma: si diventa ciechi?', 'Tutto sul Glaucoma', 'Come ridurre il colesterolo a tavola', 'Tutto su il Colesterolo alto', 'Oki Gocce', 'Oki Bustine', 'Brufen 400', 'Brufen 600', 'Endometriosi: sintomi iniziali'];
  assert.equal(new Set(diff.map(subjectKey)).size, diff.length);
});

test('Unione: resta la piu\' letta, medicinali esclusi, nessuna cifra inventata', async () => {
  const { duplicateGroups, inventedNumbers, mergeProblem } = await load('../lib/merge.js');
  const p = (slug, title, category = 'Problemi Frequenti') => ({ id: slug, slug, title, category, type: category === 'Farmaco' ? 'drug' : 'blog', content: '<p>x</p>' });
  const groups = duplicateGroups(
    [p('a', 'Tutto su la Gotta'), p('b', 'Quanto costa curare la Gotta'), p('c', 'La verità su Orzo', 'Benessere'), p('d', 'Oki', 'Farmaco'), p('e', 'Oki', 'Farmaco')],
    { a: 2, b: 9 }
  );
  assert.equal(groups.length, 1);
  assert.equal(groups[0].keep.slug, 'b');
  assert.deepEqual(groups[0].drop.map((x) => x.slug), ['a']);
  assert.equal(groups[0].title, 'Gotta: sintomi, cure e costi');
  const src = ['<p>Una visita costa 80-150 euro. Dose 1.000 mg al giorno, 2,5 mg per kg.</p>'];
  assert.deepEqual(inventedNumbers('<p>Tra 80 e 150 €, 1000 mg, 2,5 mg, in 3 passi</p>', src), []);
  assert.deepEqual(inventedNumbers('<p>Da 80 a 300 euro, 500 mg, nel 40% dei casi</p>', src), ['300', '500', '40']);
  const ok = `<h2>In breve</h2>${'<h2>Sezione</h2><p>'.concat('Testo utile della guida. '.repeat(45), '</p>').repeat(4)}`;
  assert.equal(mergeProblem(ok, src), null);
  assert.match(mergeProblem(ok.replace('Testo utile', '700 mg'), src), /700/);
  assert.match(mergeProblem('<h2>a</h2><p>corto.</p>', src), /corto/);
});

test('Nuovi articoli: scarta la stessa domanda detta con altre parole', async () => {
  const { alreadyCovered, closestTitles } = await load('../lib/duplicates.js');
  const { pickNewTopic } = await load('../lib/cronRunners.js');
  const titles = ['sciatalgia: quanto dura e come dormire', 'gotta: sintomi, cure e costi', 'come dormire meglio'];
  assert.equal(closestTitles('Sciatalgia acuta: tempi di guarigione', titles)[0].title, titles[0]);
  assert.equal(await alreadyCovered('Sciatalgia acuta: tempi di guarigione', titles, async () => '{"doppione": 1}'), titles[0]);
  assert.equal(await alreadyCovered('Sciatalgia: quando operare', titles, async () => '{"doppione": 0}'), null);
  assert.equal(await alreadyCovered('Celiachia: esami', titles, async () => assert.fail('chiamata inutile')), null);
  let first = null;
  const pick = await pickNewTopic('Problemi Frequenti', { exploit: false }, new Set(), async (t) => {
    first = first || t;
    return t === first ? 'esistente' : null;
  });
  assert.ok(pick.topic && pick.topic !== first);
});

test('Letture condivise: molte pagine insieme, una sola lettura', async () => {
  const { shareInFlight } = await load('../lib/shareInFlight.js');
  let n = 0;
  const slow = async () => {
    n += 1;
    await new Promise((r) => setTimeout(r, 5));
    if (n === 1) throw new Error('quota');
    return n;
  };
  const read = shareInFlight(slow);
  const first = await Promise.allSettled(Array.from({ length: 40 }, read));
  assert.equal(n, 1);
  assert.ok(first.every((r) => r.status === 'rejected'));
  assert.deepEqual(await Promise.all([read(), read()]), [2, 2]);
  assert.equal(await read(), 3);
  const kept = shareInFlight(slow, { keep: true });
  assert.equal(await kept(), 4);
  assert.equal(await kept(), 4);
});

test('Ricerca: parole interne, plurali, accenti, errori di battitura', async () => {
  const { buildIndex, search } = await load('../lib/searchEngine.js');
  const idx = buildIndex([
    ['a', 'Sbiancamento denti professionale: prezzi e rischi', 'Problemi Frequenti', ''],
    ['b', 'Tachipirina 1000', 'Farmaco', 'Indicata per febbre e dolore'],
    ['c', 'Perché ridere fa bene alla salute', 'Benessere', ''],
    ['d', 'Tachipirina', 'Farmaco', ''],
    ['e', 'Mal di testa: cause', 'Problemi Frequenti', ''],
  ]);
  const first = (q) => search(idx, q)[0]?.slug;
  assert.equal(first('dente'), 'a');
  assert.equal(first('tachiprina'), 'd');
  assert.equal(first('tachipirina'), 'd');
  assert.equal(first('febbre'), 'b');
  assert.equal(first('perche ridere'), 'c');
  assert.equal(first('mal di testa'), 'e');
  assert.deepEqual(search(idx, 'zzzzzz'), []);
});

test('Indice articolo e numerazione rimossa', async () => {
  const { withHeadingIds } = await load('../lib/content.js');
  const { html, toc } = withHeadingIds("<h2>1- Indicazioni Aulin</h2><p>x</p><h2><strong>3 - Studi</strong></h2><h2>Studi</h2><h2>10 consigli utili</h2>");
  assert.deepEqual(toc.map((t) => t.id), ['indicazioni-aulin', 'studi', 'studi-2', '10-consigli-utili']);
  assert.ok(html.includes('<h2 id="indicazioni-aulin">Indicazioni Aulin</h2>'));
});

test('Sanitizzazione: nessuno script o attributo passa', async () => {
  const { sanitizeHtml } = await load('../lib/sanitizeHtml.js');
  const out = sanitizeHtml('<p onclick="x()">ciao <img src=x onerror=alert(1)><strong>ok</strong></p><script>alert(1)</script><svg/onload=alert(1)>');
  assert.equal(out, '<p>ciao <strong>ok</strong></p>');
  assert.ok(!/<img|onerror=|<script/i.test(sanitizeHtml('<scr<script></script>ipt>alert(1)</script><img src=x onerror=alert(1) ')));
});

test('Calcolatori sanitari', async () => {
  const t = await load('../lib/healthTools.js');
  assert.deepEqual([t.bmi({ weight: 70, height: 175 }).value, t.bmi({ weight: 70, height: 175 }).label], [22.9, 'Normopeso']);
  assert.equal(t.bmi({ weight: 5, height: 175 }), null);
  assert.equal(t.calories({ sex: 'm', age: 30, weight: 80, height: 180, activity: 'sedentario' }).basal, 1780);
  assert.equal(t.bloodPressure({ systolic: 118, diastolic: 76 }).label, 'Ottimale');
  assert.equal(t.bloodPressure({ systolic: 125, diastolic: 92 }).label, 'Ipertensione di grado 1');
  assert.equal(t.bloodPressure({ systolic: 185, diastolic: 90 }).urgent, true);
  assert.equal(t.bloodPressure({ systolic: 80, diastolic: 120 }), null);
  const now = new Date(2026, 11, 23);
  const d = t.dueDate({ lastPeriod: '2026-10-01', cycle: 28 }, now);
  assert.equal(new Date(d.date).toISOString().slice(0, 10), '2027-07-08');
  assert.deepEqual([d.week, d.day, d.trimester], [11, 6, 1]);
  assert.equal(t.dueDate({ lastPeriod: '2027-01-01' }, now), null);
  const f = t.fertileWindow({ lastPeriod: '2026-12-01', cycle: 30 });
  assert.equal(new Date(f.ovulation).toISOString().slice(0, 10), '2026-12-17');
  assert.deepEqual(t.bedtimes({ wake: '07:00' }).map((x) => x.time), ['21:45', '23:15', '00:45']);
  assert.equal(t.water({ who: 'donna' }).drinks, 1.6);
  assert.equal(t.waistRatio({ waist: 90, height: 180 }).label, 'Rischio aumentato');
});

test('Foto: scena pertinente al titolo', async () => {
  const { relevantScenes, SCENES } = await load('../lib/photoScenes.js');
  const s = (title, category = 'Problemi Frequenti') => relevantScenes({ title, category })[0];
  assert.equal(s('Cataratta: quando operare e tempi attesa'), 'eyes');
  assert.equal(s('Come curare le afte in bocca naturalmente', 'Benessere'), 'dental');
  assert.equal(s('Cisti ovariche: quando operare'), 'womenhealth');
  assert.equal(s('Metformina', 'Farmaco'), 'diabetes');
  assert.ok(Object.values(SCENES).every(Boolean));
});

test('Controllo sintomi: emergenze riconosciute, casi comuni no', async () => {
  const { redFlag, parseAnswer, answerHtml } = await load('../lib/symptoms.js');
  for (const t of ['Ho un forte dolore al petto', 'non riesco a respirare bene', 'mi si è storta la bocca', 'ho vomitato sangue', 'mi si è gonfiata la lingua', 'mio padre è svenuto', 'mi fa male il petto', 'ho la lingua gonfia']) assert.equal(redFlag(t), 'emergency', t);
  assert.equal(redFlag('Non voglio più vivere'), 'crisis');
  for (const t of ['febbre a 38 e mal di gola', 'mal di schiena dopo uno sforzo', 'ho mangiato petto di pollo e ho mal di pancia', 'mal di testa leggero la sera', 'ho la gola gonfia di muco', 'mi è uscita la storta alla caviglia']) assert.equal(redFlag(t), null, t);
  assert.equal(parseAnswer('non è json'), null);
  const a = parseAnswer('```json\n{"urgenza":"medico","riepilogo":"<b>x</b>","cosa_fare":["riposo"]}\n```');
  assert.equal(a.level, 'doctor');
  assert.ok(answerHtml(a).includes('&lt;b&gt;x'));
});

test('Per te: propone i temi letti e mai gli articoli gia\' letti', async () => {
  const { recommend } = await load('../lib/recommend.js');
  const cat = Array.from({ length: 20 }, (_, i) => ({ slug: `s${i}`, theme: i % 2 ? 'sonno' : 'denti' }));
  const out = recommend(cat, { recent: [{ slug: 's1', progress: 1 }] }, 6);
  assert.equal(out.length, 6);
  assert.ok(!out.some((x) => x.slug === 's1'));
  assert.equal(out[0].theme, 'sonno');
});

test('Riassunto: salta i titoli e non taglia le parole', async () => {
  const { excerptOf } = await load('../lib/text.js');
  assert.equal(excerptOf('<h2>Titolo</h2><p>Una frase abbastanza lunga</p>', 15), 'Una frase…');
});
