// Ende-zu-Ende-Test: Rückruf-Wunsch (K3) und Zahlungslink (K4, ausgeschaltet).
// node tools/e2e_rueckruf.js
const { chromium } = require('playwright');
const { mehrMenue, appSchuss } = require('./e2e_hilfen');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
const PORTAL = process.env.PORTAL || 'http://localhost:8765/app/portal.html';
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
  await p.fill('input[name=name]', 'Rita Rückruf'); await p.fill('input[name=email]', 'rueckruf@test.de');
  await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await warte(700);
  await p.fill('input[name=name]', 'Elektro Rückruf'); await p.selectOption('select[name=gewerk]', 'Elektro');
  await p.click('form[data-auth] button[type=submit]'); await warte(1300);

  const token = await p.evaluate(async () => (await KDB.eins('betriebe', K.bid())).anfrage_token);
  ok(!!token && token.length >= 24, 'K3: Der Betrieb hat einen Anfrage-Link');

  // Kunde bittet über den Anfrage-Link um einen Rückruf mit Zeitfenster
  const k = await ctx.newPage(); k.on('pageerror', e => js.push('Portal: ' + e.message)); k.on('dialog', d => d.accept());
  await k.goto(PORTAL + '?testmodus#anfrage=' + token); await k.waitForTimeout(900);
  ok(await k.locator('[name=rueckruf]').count() === 1, 'K3: Im Anfrage-Link steht „Rückruf gewünscht“');
  await k.fill('[name=name]', 'Familie Rück');
  await k.fill('[name=telefon]', '0911 555444');
  await k.fill('[name=betreff]', 'Rückruf Heizung');
  await k.check('[name=rueckruf]');
  await k.selectOption('[name=zeitfenster]', 'heute 14–16 Uhr');
  await k.check('[name=ok]');
  await k.click('#anfrage button[type=submit]'); await k.waitForTimeout(1200);
  ok((await k.evaluate(() => document.body.innerText)).includes('angekommen'), 'K3: Der Kunde sieht die Bestätigung');
  const anfrage = await p.evaluate(async () => { const a = (await K.liste('anfragen'))[0]; return a ? { rueckruf: a.rueckruf, zeit: a.rueckruf_zeitfenster, betreff: a.betreff } : null; });
  ok(!!anfrage && anfrage.rueckruf === true && anfrage.zeit === 'heute 14–16 Uhr', 'K3: Rückruf und Zeitfenster stehen an der Anfrage (' + JSON.stringify(anfrage) + ')');
  await k.close();

  // Er erscheint in „Heute entscheiden“
  // Die Übersicht ist nach der Anmeldung schon offen; ein Sprung auf dieselbe Adresse zeichnet nichts neu.
  // Deshalb einmal neu laden – so wie der Betrieb die App später wieder öffnet.
  await p.goto(BASIS + '?testmodus#/uebersicht'); await p.reload(); await p.waitForSelector('#heute', { timeout: 8000 }).catch(() => {}); await warte(800);
  const heute = await p.evaluate(() => (document.getElementById('heute') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
  ok(/Rückruf vereinbaren/.test(heute) && /Rückruf gewünscht/.test(heute) && /heute 14–16 Uhr/.test(heute), 'K3: Der Rückruf-Wunsch steht in „Heute entscheiden“ (' + heute.slice(0, 120) + ')');
  await appSchuss(p, 'K3-heute-rueckruf');

  // K4: Zahlungslink ist ausgeschaltet – kein Link im Kundenportal
  await p.evaluate(async () => {
    const betrieb = await KDB.eins('betriebe', K.bid());
    await KDB.aendern('betriebe', K.bid(), { kalkulation: Object.assign({}, betrieb.kalkulation || {}, { zahlungslink: { aktiv: false } }) });
    const kunde = await K.neu('kunden', { name: 'Familie Zahlen', strasse: 'Lindenweg 4', plz: '91054', ort: 'Erlangen' });
    await K.neu('rechnungen', { nr: 'RE-2026-0002', art: 'rechnung', kunde_id: kunde.id, mwst: 19, netto: 100, brutto: 119, status: 'gestellt', datum: U.isoTag(), faellig: U.plusTage(null, 14), leistungszeitraum: 'November 2026', zahlungslink: 'https://pay.example/kundario/xyz', positionen: [{ id: U.uuid(), typ: 'pos', text: 'Arbeiten', menge: 1, einheit: 'Stk.', preis: 100 }] });
  });
  await p.goto(BASIS + '?testmodus#/einstellungen/bereiche'); await warte(1100);
  ok(await p.evaluate(() => { const e = document.querySelector('[data-a-change=zahlungslink]'); return !!e && e.checked === false; }), 'K4: Der Schalter für den Zahlungslink ist standardmäßig aus');
  const reToken = await p.evaluate(async () => (await K.liste('rechnungen', { wo: { nr: 'RE-2026-0002' } }))[0].portal_token);
  const rechnung = await ctx.newPage(); rechnung.on('pageerror', e => js.push('Portal: ' + e.message));
  await rechnung.goto(PORTAL + '?testmodus#rechnung=' + reToken); await rechnung.waitForTimeout(1000);
  ok(!(await rechnung.evaluate(() => document.body.innerText)).includes('Online bezahlen'), 'K4: Ohne Freigabe erscheint kein Zahlungslink');
  await rechnung.close();

  // Nach der Freigabe erscheint der Link – die Daten bleiben gleich
  await p.goto(BASIS + '?testmodus#/einstellungen/bereiche'); await warte(1200);
  await p.check('[data-a-change=zahlungslink]'); await warte(1500);
  const rechnung2 = await ctx.newPage(); rechnung2.on('pageerror', e => js.push('Portal: ' + e.message));
  await rechnung2.goto(PORTAL + '?testmodus#rechnung=' + reToken); await rechnung2.waitForTimeout(1000);
  ok(await rechnung2.evaluate(() => { const a = document.querySelector('.karte a[href^="https://pay.example"]'); return !!a && /Jetzt bezahlen/.test(a.textContent); }), 'K4: Nach der Freigabe steht der Zahlungslink im Kundenportal');
  await appSchuss(rechnung2, 'K4-zahlungslink');
  await rechnung2.close();

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
