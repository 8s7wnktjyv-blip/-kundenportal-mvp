// Ende-zu-Ende-Test: Mieter-Meldung per QR, öffentliche Formularseite und Hausverwaltungs-Postfach.
const { chromium } = require('playwright');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const b = await chromium.launch(), failures = [], ok = (condition, text) => { console.log((condition ? 'OK  ' : 'FEHLER ') + text); if (!condition) failures.push(text); };
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } }), p = await ctx.newPage(), js = [];
  require('./e2e_hilfen').mehrMenue(p);
  p.on('pageerror', e => js.push(e.message)); p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  const wait = (ms = 400) => p.waitForTimeout(ms), go = async (view) => { await p.goto(BASIS + '?testmodus#/' + view); await wait(700); };
  const submitDialog = async () => { await p.click('dialog[open] footer button[value="ok"]'); await wait(500); };
  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear()); await p.goto(BASIS + '?testmodus#registrieren'); await wait(600);
  await p.fill('input[name=name]', 'Hausverwaltung Test'); await p.fill('input[name=email]', 'qr-hv@test.invalid'); await p.fill('input[name=pw]', 'synthetic-test-123'); await p.check('input[name=agb]'); await p.click('form[data-auth] button[type=submit]'); await wait(500);
  await p.fill('input[name=name]', 'Hausverwaltung QR Test'); await p.selectOption('select[name=gewerk]', 'Hausverwaltung'); await p.click('form[data-auth] button[type=submit]'); await wait(1600);
  await go('objekte/neu');
  await p.fill('dialog[open] [name=name]', 'Testobjekt QR Nord'); await p.fill('dialog[open] [name=einheiten]', '8'); await p.fill('dialog[open] [name=strasse]', 'Synthetische Straße 1'); await p.fill('dialog[open] [name=plz]', '00000'); await p.fill('dialog[open] [name=ort]', 'Testort'); await submitDialog(); await wait(700);
  const data = await p.evaluate(async () => { const o = (await K.liste('objekte'))[0]; return { id: o.id, token: o.mieter_melde_token, link: document.querySelector('#mieter-link')?.value, qr: !!document.querySelector('.mieter-qr svg') }; });
  ok(data.token && data.token.length === 36, 'Objekt erhält ein privates, zufälliges QR-Token');
  ok(data.link && data.link.includes('portal.html') && data.link.endsWith('#mieter=' + data.token), 'Objektseite stellt den individuellen Mieter-Link bereit');
  ok(data.qr, 'QR-Code wird lokal als SVG angezeigt');
  ok((await p.locator('.nav a[data-v=meldungen]').count()) === 1, 'Hausverwaltung erhält einen eigenen Bereich für Mieter-Meldungen');

  await p.goto(BASIS + 'portal.html?testmodus#mieter=' + data.token); await wait(800);
  ok((await p.locator('h1').first().innerText()).includes('Schaden oder Anliegen melden'), 'QR-Link öffnet das anonyme Meldeformular');
  ok((await p.locator('#mieter-meldung').innerText()).includes('fragt keine Kontaktdaten ab') && !(await p.locator('#mieter-meldung input[type=email]').count()), 'Formular fragt weder Namen noch Kontaktdaten ab');
  await p.fill('#mieter-meldung [name=titel]', 'Licht im Treppenhaus defekt'); await p.fill('#mieter-meldung [name=ort]', '2. Stock'); await p.fill('#mieter-meldung [name=beschreibung]', 'Synthetische Meldung ohne Personendaten.'); await p.click('#mieter-meldung button[type=submit]'); await wait(700);
  ok((await p.locator('#portal').innerText()).includes('Meldung ist angekommen'), 'Meldung wird angenommen und bestätigt');
  await p.goto(BASIS + '?testmodus#/meldungen'); await wait(800);
  ok((await p.locator('#inhalt').innerText()).includes('Licht im Treppenhaus defekt'), 'Meldung erscheint im Postfach der Hausverwaltung');
  const mid = await p.locator('a[href^="#/meldungen/"]').first().getAttribute('href');
  await go(mid.slice(2));
  await p.selectOption('[data-a-change=mieterMeldungStatus]', 'in_arbeit'); await wait(600);
  ok(await p.evaluate(async () => (await K.liste('mieter_meldungen'))[0].status === 'in_arbeit'), 'Hausverwaltung kann Meldung auf „In Arbeit“ setzen');
  await p.evaluate(() => { U.mailProgramm = (an, betreff, text) => { window.__mail = { an: an, betreff: betreff, text: text }; }; });
  ok(await p.locator('[data-a=meldungWeitergeben].btn-signal').count() === 1, 'A5: „An Fachbetrieb weitergeben“ ist der eine Hauptknopf');
  await p.click('[data-a=meldungWeitergeben]'); await wait(400);
  await p.fill('dialog[open] [name=an]', 'fachbetrieb@example.org'); await submitDialog(); await wait(600);
  ok(await p.evaluate(() => { const m = window.__mail || {}; return m.an === 'fachbetrieb@example.org' && /Licht im Treppenhaus defekt/.test(m.text || '') && /Testobjekt QR Nord/.test(m.text || ''); }), 'A5: Nachricht an den Fachbetrieb vorbereitet, ohne kostenpflichtigen Versand');

  await go('objekte/' + data.id); await p.click('[data-a=mieterTokenErneuern]'); await wait(300); await p.click('dialog[open] footer button[value="ok"]'); await wait(700);
  const newToken = await p.evaluate(async () => (await KDB.eins('objekte', location.hash.split('/')[2])).mieter_melde_token);
  ok(newToken && newToken !== data.token, 'QR-Link kann erneuert werden');
  await p.goto(BASIS + 'portal.html?testmodus#mieter=' + data.token); await wait(500);
  ok((await p.locator('#portal').innerText()).includes('Link ungültig'), 'Alter QR-Link wird nach Erneuerung ungültig');
  await p.goto(BASIS + 'portal.html?testmodus#mieter=' + newToken); await wait(500);
  ok((await p.locator('#mieter-meldung').count()) === 1, 'Neuer QR-Link öffnet weiterhin das Formular');
  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 5)));
  await b.close(); console.log(failures.length ? `\n${failures.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN'); process.exit(failures.length ? 1 : 0);
})();
