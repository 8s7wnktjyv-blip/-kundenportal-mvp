// Ende-zu-Ende-Tests der UX-Änderungen 1–9, im lokalen Testmodus.
const { chromium } = require('playwright');
const { appSchuss } = require('./e2e_hilfen');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
  const errors = [], failures = [];
  const ok = (condition, text) => { console.log((condition ? 'OK  ' : 'FEHLER ') + text); if (!condition) failures.push(text); };
  const wait = (ms = 500) => page.waitForTimeout(ms);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASIS + '?testmodus#registrieren'); await page.evaluate(() => localStorage.clear());
  await page.goto(BASIS + '?testmodus#registrieren'); await wait();
  await page.fill('input[name=name]', 'Anna UX'); await page.fill('input[name=email]', 'ux@test.de'); await page.fill('input[name=pw]', 'geheim123'); await page.check('input[name=agb]');
  await page.click('form[data-auth] button[type=submit]'); await wait();
  await page.fill('input[name=name]', 'Elektrobetrieb UX'); await page.selectOption('select[name=gewerk]', 'Elektro'); await page.click('form[data-auth] button[type=submit]'); await wait(1000);

  ok(await page.locator('.unten a[data-v=assistent]').count() === 0, 'Assistent aus der mobilen Schnellzugriffsleiste entfernt');
  ok(await page.locator('.unten a[data-v=kalender]').count() === 1, 'Geschäftsführung erhält den Kalender im Schnellzugriff');
  await page.goto(BASIS + '?testmodus#/einstellungen'); await wait();
  for (const item of ['Betrieb', 'Rechnung & Steuer', 'Team', 'Anbindungen', 'Abo']) ok((await page.locator('#inhalt').innerText()).includes(item), 'Einstellungen zeigen Unterseite ' + item);
  await page.goto(BASIS + '?testmodus#/einstellungen/betrieb'); await wait();
  ok(await page.locator('#anfrage-link, #re-programm').count() === 0, 'Integrationen erscheinen nicht auf der Betriebsseite');
  await page.goto(BASIS + '?testmodus#/einstellungen/anbindungen'); await wait();
  ok(await page.locator('#anfrage-link').count() === 1 && await page.locator('#re-programm').count() === 1, 'Anfrage-Link und Rechnungsprogramm erscheinen unter Anbindungen');
  await page.goto(BASIS + '?testmodus#/einstellungen/rechnung'); await wait();
  await page.fill('form[data-f=betrieb] [name=iban]', 'DE89 3704 0044 0532 0130 00'); await page.click('form[data-f=betrieb] .knoepfe > button.btn-signal'); await wait();
  ok(await page.evaluate(() => K.ctx.betrieb.iban === 'DE89370400440000000000000000' || K.ctx.betrieb.iban === 'DE89370400440532013000'), 'Rechnungsdaten lassen sich auf ihrer Unterseite speichern');
  await page.goto(BASIS + '?testmodus#/einstellungen/betrieb'); await wait(700);
  ok(await page.locator('form[data-f=datenschutz] [name=aufbewahrung_monate]').inputValue() === '24', 'Aufbewahrung ist mit 24 Monaten vorbelegt');

  await page.goto(BASIS + '?testmodus#/kunden/neu'); await wait();
  await page.fill('[name=name]', 'Beispiel Kunde UX'); await page.selectOption('[name=anrede]', 'frau');
  // Design 2027: Eingabe am Handy Schritt für Schritt, Speichern erst im letzten Schritt.
  for (let s = 0; s < 6 && !(await page.locator('form[data-f=kunde] button[type=submit]').isVisible()); s++) { await page.click('form[data-f=kunde] [data-schritt-weiter]'); await wait(300); }
  await page.click('form[data-f=kunde] button[type=submit]'); await wait();
  const customer = await page.evaluate(() => KDB.liste('kunden').then(xs => xs.find(x => x.name === 'Beispiel Kunde UX')));
  ok(!!customer && customer.anrede === 'frau', 'Kundenanrede wird gespeichert');
  const offer = await page.evaluate(async (kunde) => K.neu('angebote', { nr: await K.nr('AN'), kunde_id: kunde, titel: 'UX-Angebot', einleitung: 'vielen Dank für Ihre Anfrage.', positionen: [{ id: U.uuid(), typ: 'pos', text: 'Elektroprüfung', menge: 1, einheit: 'pausch.', preis: 100 }], netto: 100, brutto: 119 }), customer.id);
  await page.goto(BASIS + '?testmodus#/angebote/' + offer.id); await wait();
  ok(await page.locator('.kopf-knoepfe .btn-signal').count() === 1, 'Angebotsentwurf hat genau einen hervorgehobenen Hauptknopf');
  ok(!(await page.locator('.ablauf').innerText()).includes('Zum Angebot'), 'Zusätzlicher „Zum Angebot“-Knopf entfernt');
  ok(await page.locator('.mehr-aktionen summary').innerText() === 'Mehr …', 'Weitere Angebotsaktionen sind unter „Mehr …“ gebündelt');
  const print = await page.locator('[data-a=angebotDruck]').count();
  ok(print === 1 && await page.locator('[data-a=angebotDruck]').evaluate(el => !!el.closest('.mehr-aktionen')), 'Drucken ist eine zusätzliche Angebotsaktion');
  await page.click('.mehr-aktionen summary'); await wait();
  ok(await page.locator('.mehr-aktionen').evaluate(el => el.open), 'Mehr-Aktionen-Menü lässt sich öffnen');
  await appSchuss(page, 'Mehr-angebot-offen');

  const invoiceDraft = await page.evaluate(async (kundeId) => K.neu('rechnungen', Object.assign(K.reStandard(), { nr: 'ENTWURF-UX-01', kunde_id: kundeId, status: 'entwurf', datum: U.isoTag(), positionen: [{ id: U.uuid(), typ: 'pos', text: 'Elektroprüfung', menge: 1, einheit: 'pausch.', preis: 100 }], netto: 100, brutto: 119 })), customer.id);
  await page.goto(BASIS + '?testmodus#/rechnungen/' + invoiceDraft.id); await wait();
  ok(await page.locator('.kopf-knoepfe > [data-a=rechnungStellen].btn-signal').count() === 1, 'Rechnungsentwurf hat nur „Rechnung stellen“ als Hauptaktion');
  ok(await page.locator('.mehr-aktionen-menu [data-a=rechnungDruck]').count() === 1 && await page.locator('.mehr-aktionen-menu [data-a=rechnungLoeschen]').count() === 1, 'Vorschau und Löschen stehen bei Rechnungsentwürfen unter „Mehr …“');
  ok(await page.locator('#re-form > .knoepfe > button.btn-outline').count() === 1, 'Entwurf speichern ist eine Nebenaktion');
  const invoiceSent = await page.evaluate(async (kundeId) => K.neu('rechnungen', Object.assign(K.reStandard(), { nr: 'RE-UX-01', kunde_id: kundeId, status: 'gestellt', datum: U.isoTag(), faellig: U.plusTage(null, 14), portal_token: U.uuid(), portal_aktiv: true, positionen: [{ id: U.uuid(), typ: 'pos', text: 'Elektroprüfung', menge: 1, einheit: 'pausch.', preis: 100 }], netto: 100, brutto: 119 })), customer.id);
  await page.goto(BASIS + '?testmodus#/rechnungen/' + invoiceSent.id); await wait();
  ok(await page.locator('.kopf-knoepfe > [data-a=zahlung].btn-signal').count() === 1, 'Offene Rechnung hat „Zahlung erfassen“ als einzige Hauptaktion');
  ok(await page.locator('.mehr-aktionen-menu [data-a=rechnungUebergeben]').count() === 1, 'Übergabe ans Rechnungsprogramm ist unter „Mehr …“');

  const portalAngebot = await page.evaluate(async (kundeId) => K.neu('angebote', { nr: await K.nr('AN'), kunde_id: kundeId, titel: 'Portal-Anrede', einleitung: 'vielen Dank für Ihre Anfrage.', positionen: [{ id: U.uuid(), typ: 'pos', text: 'Elektroprüfung', menge: 1, einheit: 'pausch.', preis: 100 }], netto: 100, brutto: 119, status: 'gesendet', gesendet_at: new Date().toISOString(), gueltig_bis: U.plusTage(null, 14) }), customer.id);
  const portalLink = await page.evaluate((token) => K.portalLink('angebot', token), portalAngebot.portal_token);
  await page.goto(portalLink); await wait(800);
  const portalText = await page.evaluate(() => (document.getElementById('portal') || {}).textContent || '');
  ok(portalText.includes('Sehr geehrte Frau UX'), 'Kundenportal zeigt dieselbe Anrede wie Druck und PDF');

  await page.goto(BASIS + '?testmodus#/anfragen'); await wait();
  ok(await page.locator('.pipeline').count() === 0, 'Anfragen öffnen am Handy als Liste');
  await page.evaluate(async (kundeId) => {
    await K.neu('anfragen', { betreff: 'UX-Anfrage mit Kunde', kunde_id: kundeId, kanal: 'telefon', status: 'neu' });
    await K.neu('anfragen', { betreff: 'UX-Anfrage ohne Kunde', kanal: 'formular', status: 'neu' });
  }, customer.id);
  await page.evaluate(() => K.neuLaden()); await wait(800);
  const anfragen = await page.evaluate(() => (document.querySelector('#inhalt .tabelle') || {}).textContent || '');
  const listenStand = await page.evaluate(() => (document.getElementById('inhalt') || {}).innerText.replace(/\s+/g, ' ').slice(0, 160));
  ok(await page.locator('td.vorgang-cell .vorgang-haupt').count() === 2, 'Anfragenliste stellt den Kunden voran (' + listenStand + ')');
  ok(anfragen.includes('Beispiel Kunde UX') && anfragen.includes('UX-Anfrage ohne Kunde'), 'Anfragenliste zeigt Kunde und Titel');
  ok(anfragen.includes('Kunde fehlt') && !anfragen.includes('–'), 'Fehlende Kundendaten sind benannt statt als leeres Feld');
  await page.goto(BASIS + '?testmodus#/uebersicht'); await page.reload();
  const kpiAnfragen = () => page.evaluate(() => {
    const k = Array.from(document.querySelectorAll('.kpis .kpi')).filter(x => (x.textContent || '').indexOf('Neue Anfragen') > -1)[0];
    return k ? { zahl: ((k.querySelector('b') || {}).textContent || '').trim(), text: ((k.querySelector('small') || {}).textContent || '').trim() } : null;
  });
  // Auf den angezeigten Zustand warten (die Zahl zählt beim Aufbau hoch), nicht auf eine feste Zeit
  const warteKpi = (zahl, text) => page.waitForFunction(([z, t]) => {
    const k = Array.from(document.querySelectorAll('.kpis .kpi')).filter(x => (x.textContent || '').indexOf('Neue Anfragen') > -1)[0];
    return !!k && ((k.querySelector('b') || {}).textContent || '').trim() === z && ((k.querySelector('small') || {}).textContent || '').trim() === t;
  }, [zahl, text], { timeout: 5000 }).catch(() => {});
  await warteKpi('2', 'warten auf Sie');
  const kpiZwei = await kpiAnfragen();
  const kpiStand = await page.evaluate(() => (document.querySelector('.kpis') || {}).innerText.replace(/\s+/g, ' ').slice(0, 200));
  ok(!!kpiZwei && kpiZwei.zahl === '2' && kpiZwei.text === 'warten auf Sie', 'Kennzahl nennt zwei Anfragen in der Mehrzahl (' + kpiStand + ')');
  await page.evaluate(async () => { const a = (await KDB.liste('anfragen', { wo: { status: 'neu' } }))[0]; await KDB.aendern('anfragen', a.id, { status: 'gewonnen' }); });
  await page.goto(BASIS + '?testmodus#/uebersicht'); await page.reload();
  await warteKpi('1', 'wartet auf Sie');
  const kpiEins = await kpiAnfragen();
  const kpiStandEins = await page.evaluate(() => (document.querySelector('.kpis') || {}).innerText.replace(/\s+/g, ' ').slice(0, 200));
  ok(!!kpiEins && kpiEins.zahl === '1' && kpiEins.text === 'wartet auf Sie', 'Kennzahl nennt eine Anfrage in der Einzahl (' + kpiStandEins + ')');
  const leereKpis = await page.evaluate(() => Array.from(document.querySelectorAll('.kpis .kpi b')).map(b => (b.textContent || '').trim()).filter(t => t === '–' || /^0,00/.test(t)));
  ok(leereKpis.length === 0, 'Keine leeren Kennzahlen auf der Übersicht');
  const toastOne = await page.evaluate(() => { U.toast('Erste Meldung'); U.toast('Zweite Meldung'); return document.querySelectorAll('#toasts .toast').length; });
  ok(toastOne === 1, 'Es wird höchstens eine Toast-Meldung gleichzeitig angezeigt');
  page.evaluate(() => { void U.dialog('UX-Test', '<p>Dialog schließen</p>'); });
  await wait(100);
  await page.goto(BASIS + '?testmodus#/kunden'); await wait();
  ok(await page.locator('dialog[open]').count() === 0, 'Offener Dialog schließt beim Seitenwechsel');
  const dialogZwei = await page.evaluate(async () => {
    void U.dialog('Erster Dialog', '<p>eins</p>');
    void U.dialog('Zweiter Dialog', '<p>zwei</p>');
    await new Promise((r) => setTimeout(r, 80));
    const offen = Array.from(document.querySelectorAll('dialog[open]'));
    const titel = offen.map((d) => ((d.querySelector('h2') || {}).textContent || '').trim());
    U.dialogSchliessen();
    await new Promise((r) => setTimeout(r, 80));
    return { n: offen.length, titel: titel.join('|') };
  });
  ok(dialogZwei.n === 1 && dialogZwei.titel === 'Zweiter Dialog', 'Beim Öffnen eines neuen Dialogs schließt der vorherige');
  await page.goto(BASIS + '?testmodus#/einstellungen/betrieb'); await wait();
  await page.click('[data-a=beispiel]'); await wait(300);
  await page.click('dialog[open] footer button[value=ok]'); await wait(900);
  const beispiele = await page.evaluate(async () => ({
    anfragen: (await K.liste('anfragen')).filter(a => /^Beispiel/.test(a.betreff)).map(a => a.betreff),
    angebote: (await K.liste('angebote')).filter(a => /^Beispiel/.test(a.titel)).map(a => a.titel),
    kunden: (await K.liste('kunden')).filter(k => /^Beispiel/.test(k.name)).map(k => k.name + " / " + (k.anrede || "keine")),
    auftraege: (await K.liste('auftraege')).filter(a => /^Beispiel/.test(a.titel)).map(a => a.titel)
  }));
  ok(beispiele.anfragen.some(t => /Sicherungskasten/.test(t)) && beispiele.angebote.some(t => /Steckdosen/.test(t)), 'Beispielanfrage und -angebot passen zum Gewerk Elektro');
  ok(beispiele.auftraege.some(t => /Zählerkasten/.test(t)), 'Beispielauftrag passt zum Gewerk Elektro');
  ok(beispiele.kunden.every(k => /^Beispiel/.test(k)) && beispiele.kunden.some(k => /familie$/.test(k)), 'Beispielkunden sind gekennzeichnet und tragen eine Anrede');
  ok(errors.length === 0, 'Keine JavaScript-Fehler: ' + JSON.stringify(errors.slice(0, 3)));
  await browser.close();
  console.log(failures.length ? `\n${failures.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(failures.length ? 1 : 0);
})();
