// Ende-zu-Ende-Test: Aufmaß per Sprache ins Angebot (K1) – mit getipptem Text,
// weil ein Kopfhörer-/Mikrofontest im Browser nicht möglich ist.
// node tools/e2e_aufmass_sprache.js
const { chromium } = require('playwright');
const { mehrMenue, appSchuss } = require('./e2e_hilfen');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const b = await chromium.launch();
  const fehler = [], ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = mehrMenue(await ctx.newPage()), js = [];
  p.on('pageerror', e => js.push(e.message));
  p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  p.on('dialog', d => d.accept());
  p.setDefaultTimeout(20000);
  const warte = (ms = 600) => p.waitForTimeout(ms);

  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear());
  await p.goto(BASIS + '?testmodus#registrieren'); await warte(700);
  await p.fill('input[name=name]', 'Anna Aufmass'); await p.fill('input[name=email]', 'aufmass-sprache@test.de');
  await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await warte(700);
  await p.fill('input[name=name]', 'Maler Aufmass'); await p.selectOption('select[name=gewerk]', 'Maler und Lackierer');
  await p.click('form[data-auth] button[type=submit]'); await warte(1300);

  // Katalog mit einer Leistung, damit ein Preis vorgeschlagen wird
  const ids = await p.evaluate(async () => {
    const k = await K.neu('kunden', { name: 'Familie Aufmass', strasse: 'Lindenweg 4', plz: '91054', ort: 'Erlangen' });
    await K.neu('artikel', { typ: 'leistung', text: 'Steckdose Unterputz setzen', einheit: 'Stk.', kategorie: 'Installation', preis: 32, aktiv: true });
    await K.neu('artikel', { typ: 'leistung', text: 'Wandflächen streichen, Dispersion', einheit: 'm²', kategorie: 'Innen', preis: 9.5, aktiv: true });
    const an = await K.neu('angebote', { nr: 'AN-2026-0009', kunde_id: k.id, titel: 'Aufmaß per Sprache', mwst: 19, einleitung: 'vielen Dank für Ihre Anfrage.', positionen: [] });
    return { k: k.id, an: an.id };
  });
  await p.goto(BASIS + '?testmodus#/angebote/' + ids.an); await warte(1000);

  ok(await p.locator('[data-a=aufmassSprache]').count() === 1, 'K1: Knopf „Aufmaß per Sprache“ steht im Angebots-Entwurf');
  await p.click('[data-a=aufmassSprache]'); await warte(600);
  ok((await p.locator('dialog[open]').innerText()).includes('Messung'), 'K1: Feld für die Messung (ohne Spracherkennung zum Tippen)');
  await p.fill('dialog[open] [name=text]', 'Wand Küche drei zwanzig mal zwei fünfzig, vier Steckdosen');
  await p.click('dialog[open] footer button[value="ok"]'); await warte(700);
  const liste = await p.locator('dialog[open]').innerText();
  ok(/Wandfläche Küche/.test(liste) && /8 m²/.test(liste), 'K1: Vorschlag „Wandfläche Küche“ mit 8 m² (' + liste.replace(/\s+/g, ' ').slice(0, 160) + ')');
  ok(/Steckdose/.test(liste) && /4 Stk\./.test(liste), 'K1: Vorschlag „Steckdose“ mit 4 Stk.');
  await appSchuss(p, 'K1-aufmass-sprache');
  await p.click('dialog[open] footer button[value="ok"]'); await warte(1200);

  const pos = await p.evaluate(async (id) => { const a = await KDB.eins('angebote', id); return a.positionen.map(x => ({ text: x.text, menge: x.menge, einheit: x.einheit, preis: x.preis })); }, ids.an);
  ok(pos.length === 2 && pos.some(x => x.text === 'Wandfläche Küche' && x.menge === 8 && x.einheit === 'm²'), 'K1: Zwei Positionen stehen im Angebot (' + JSON.stringify(pos) + ')');
  ok(pos.some(x => x.einheit === 'Stk.' && x.menge === 4 && x.preis === 32), 'K1: Preis aus dem Katalog übernommen (4 × Steckdose = 32 €)');
  const summe = await p.evaluate(async (id) => { const a = await KDB.eins('angebote', id); return { netto: a.netto, brutto: a.brutto }; }, ids.an);
  ok(summe.netto > 0 && summe.brutto > summe.netto, 'K1: Summen sind neu gerechnet (' + summe.netto + ' € netto)');
  // Im Positionseditor steht der Text in Eingabefeldern (value), nicht im Fließtext der Seite
  ok(/Wandfläche Küche/.test(await p.evaluate(() => { const i = document.getElementById('inhalt'); return i.innerText + ' ' + [...i.querySelectorAll('input, textarea')].map(x => x.value).join(' '); })), 'K1: Positionen stehen im Angebot auf dem Bildschirm');

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
