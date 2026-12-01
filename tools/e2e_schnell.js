// Ende-zu-Ende-Test: Von der Anfrage bis zum gesendeten Angebot in höchstens 6 Taps.
// node tools/e2e_schnell.js
const { chromium } = require('playwright');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const b = await chromium.launch();
  const fehler = [], ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  const p = await (await b.newContext({ viewport: { width: 1360, height: 900 } })).newPage(), js = [];
  p.on('pageerror', e => js.push(e.message));
  p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  const warte = (ms = 500) => p.waitForTimeout(ms);
  const geh = async (v) => { await p.goto(BASIS + '?testmodus#/' + v); await warte(800); };

  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear());
  await p.goto(BASIS + '?testmodus#registrieren'); await warte(600);
  await p.fill('input[name=name]', 'Sven Schnell'); await p.fill('input[name=email]', 'schnell@test.de'); await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await warte(700);
  await p.fill('input[name=name]', 'Elektro Schnell'); await p.selectOption('select[name=gewerk]', 'Elektro'); await p.click('form[data-auth] button[type=submit]'); await warte(1500);

  // Katalog mit den eigenen Preisen – daraus kommt der Angebotsvorschlag
  const ids = await p.evaluate(async () => {
    for (const [t, pr] of [['Steckdose tauschen', 45], ['Leitung verlegen', 12.5], ['Anfahrt Pauschale', 39]])
      await K.neu('artikel', { typ: 'leistung', text: t, einheit: 'Stk.', preis: pr, aktiv: true });
    const k = await K.neu('kunden', { name: 'Familie Schnell', email: 'kunde@example.org', telefon: '0911 123456' });
    const a = await K.neu('anfragen', { betreff: '3 Steckdosen tauschen', beschreibung: 'Küche, drei Steckdosen bitte tauschen.', kunde_id: k.id, kanal: 'telefon', status: 'neu' });
    return { anfrage: a.id, kunde: k.id };
  });

  // C1: Taps zählen – Anfrage öffnen, Vorschlag, Entwurf, senden, bestätigen
  await geh('anfragen');
  let tipps = 0;
  const tipp = async (sel) => { await p.click(sel); tipps++; await warte(700); };
  await tipp('a[href="#/anfragen/' + ids.anfrage + '"]');
  await tipp('#inhalt [data-a=angebotVorschlag]');
  await tipp('dialog[open] footer button[value=ok]');
  await tipp('#inhalt [data-a=angebotSenden]');
  await tipp('dialog[open] footer button[value=link]');
  const angebot = await p.evaluate(async (kid) => (await K.liste('angebote', { wo: { kunde_id: kid } }))[0], ids.kunde);
  ok(!!angebot && angebot.status === 'gesendet', 'C1: Angebot ist nach ' + tipps + ' Taps gesendet');
  ok(tipps <= 6, 'C1: Höchstens 6 Taps von der Anfrage bis zum gesendeten Angebot (' + tipps + ')');

  // C2: Katalogsuche mit Tippfehler, zuletzt genutzte Position oben
  const entwurf = await p.evaluate(async (kid) => K.neu('angebote', { nr: await K.nr('AN'), kunde_id: kid, titel: 'Katalogtest', mwst: K.mwst(), positionen: [{ id: U.uuid(), typ: 'pos', text: '', menge: 1, einheit: 'Stk.', preis: 0 }] }), ids.kunde);
  await geh('angebote/' + entwurf.id);
  await p.click('[data-pe=katalog]'); await warte(700);
  const ersteZeile = await p.evaluate(() => (document.querySelector('.kat-wahl label') || {}).innerText || '');
  ok(/Steckdose tauschen/.test(ersteZeile) && /zuletzt/.test(ersteZeile), 'C2: Zuletzt genutzte Position steht oben');
  await p.fill('[data-kat-filter]', 'Steckdsoe'); await warte(400);
  ok(await p.evaluate(() => [...document.querySelectorAll('.kat-wahl label')].filter(x => !x.hidden).some(x => /Steckdose tauschen/.test(x.innerText))), 'C2: Suche toleriert einen Tippfehler');
  await p.click('dialog[open] footer button[value=""]'); await warte(300);

  // C3: Drei Angebotsvorlagen je Gewerk, mit einem Tipp übernehmen
  await geh('katalog');
  await p.click('[data-a=startpaket]'); await warte(600);
  await p.click('dialog[open] footer button[value=ok]'); await warte(1200);
  const vorlagen = await p.evaluate(async () => (await K.liste('vorlagen')).map(v => v.titel));
  ok(vorlagen.length === 3 && vorlagen.every(t => /^Elektro: /.test(t)), 'C3: Drei Angebotsvorlagen für das Gewerk (' + vorlagen.join(', ') + ')');
  await geh('angebote/' + entwurf.id);
  ok(await p.locator('[data-a=vorlageSchnell]').count() === 3, 'C3: Drei Vorlagen stehen mit einem Tipp im Angebot');
  const vorher = await p.evaluate(() => K._angebot.positionen.filter(x => x.typ === 'pos' && String(x.text).trim()).length);
  await p.click('[data-a=vorlageSchnell]'); await warte(900);
  const nachher = await p.evaluate(async (id) => (await KDB.eins('angebote', id)).positionen.filter(x => x.typ === 'pos' && String(x.text).trim()).length, entwurf.id);
  ok(nachher > vorher, 'C3: Ein Tipp übernimmt die Vorlage (' + vorher + ' → ' + nachher + ' Positionen)');

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close(); console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN'); process.exit(fehler.length ? 1 : 0);
})();
