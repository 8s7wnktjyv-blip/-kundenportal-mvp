// Ende-zu-Ende-Test: Alles exportieren mit einem Tipp (V1) – ZIP mit allen Tabellen,
// jeder Rechnung als PDF (ZUGFeRD) und als E-Rechnung (XML).
// node tools/e2e_export.js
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
  // page.evaluate kennt keine Frist: der Export darf nicht ewig hängen
  const mitZeit = (fn, arg, ms = 90000) => Promise.race([p.evaluate(fn, arg), new Promise(r => setTimeout(() => r('ZEIT'), ms))]);

  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear());
  await p.goto(BASIS + '?testmodus#registrieren'); await warte(700);
  await p.fill('input[name=name]', 'Gerd Export'); await p.fill('input[name=email]', 'export@test.de');
  await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await warte(700);
  await p.fill('input[name=name]', 'Maler Export'); await p.selectOption('select[name=gewerk]', 'Maler und Lackierer');
  await p.click('form[data-auth] button[type=submit]'); await warte(1300);

  // Betrieb, Kunde, Angebot, Auftrag, Zeit und eine gestellte Rechnung anlegen
  await p.evaluate(async () => {
    await KDB.aendern('betriebe', K.bid(), { name: 'Maler Export', inhaber: 'Gerd Export', strasse: 'Hauptstr. 1', plz: '91080', ort: 'Uttenreuth', steuernummer: '216/123/45678', iban: 'DE89370400440532013000', bank: 'Sparkasse' });
    const k = await K.neu('kunden', { name: 'Familie Export', strasse: 'Lindenweg 4', plz: '91054', ort: 'Erlangen' });
    const an = await K.neu('angebote', { nr: 'AN-2026-0001', kunde_id: k.id, titel: 'Export', mwst: 19, positionen: [{ id: U.uuid(), typ: 'pos', text: 'Wände streichen', menge: 1, einheit: 'Stk.', preis: 100 }] });
    const au = await K.neu('auftraege', { nr: 'AU-2026-0001', kunde_id: k.id, angebot_id: an.id, titel: 'Export', wert_netto: 100 });
    await K.neu('termine', { auftrag_id: au.id, kunde_id: k.id, titel: 'Export', beginn: new Date().toISOString(), mitarbeiter: [K.ctx.user.id] });
    await K.neu('zeiten', { user_id: K.ctx.user.id, beginn: new Date(Date.now() - 36e5).toISOString(), ende: new Date().toISOString(), art: 'arbeit' });
    await K.neu('rechnungen', { nr: 'RE-2026-0001', art: 'schluss', kunde_id: k.id, auftrag_id: au.id, mwst: 19, netto: 100, brutto: 119, status: 'gestellt', datum: U.isoTag(), faellig: U.plusTage(null, 14), leistungszeitraum: 'November 2026', positionen: [{ id: U.uuid(), typ: 'pos', text: 'Wände streichen', menge: 1, einheit: 'Stk.', preis: 100 }] });
  });

  const dateien = await mitZeit(async () => (await K.exportBauen(true)).map(x => ({ name: x.name, groesse: x.daten.length, anfang: String.fromCharCode.apply(null, x.daten.slice(0, 4)) })));
  ok(dateien !== 'ZEIT', 'V1: Der Export ist in 90 Sekunden fertig' + (dateien === 'ZEIT' ? ' (Zeit überschritten)' : ''));
  if (dateien === 'ZEIT') { await b.close(); console.log('\n1 FEHLER'); process.exit(1); }
  const namen = dateien.map(x => x.name);
  const lesen = await mitZeit(async () => { const l = await K.exportBauen(false); return new TextDecoder().decode(l[0].daten); }, null, 60000);
  ok(namen.includes('LESEN.txt') && /Ihre Daten gehören Ihnen/.test(String(lesen)), 'V1: Hinweis „Ihre Daten gehören Ihnen – jederzeit mitnehmen“ liegt im ZIP');
  for (const t of ['kunden', 'anfragen', 'angebote', 'auftraege', 'rechnungen', 'zeiten', 'termine', 'artikel', 'lager', 'belege', 'kasse']) {
    ok(namen.includes('daten/' + t + '.json'), 'V1: ZIP enthält die Tabelle ' + t);
  }
  ok(namen.includes('daten/alles.json'), 'V1: ZIP enthält eine Gesamtdatei');
  for (const t of ['maengel', 'kolonnen', 'kolonnen_mitglieder', 'ablauf_laeufe', 'nachrichten', 'uebergaben', 'frist_nachweise', 'aenderungsprotokoll']) {
    ok(namen.includes('daten/' + t + '.json'), 'Export: ZIP enthält auch die Tabelle ' + t);
  }
  ok(namen.includes('daten/kunden.csv') && namen.includes('daten/rechnungen.csv'), 'Export: CSV je Tabelle für Excel/LibreOffice');
  ok(namen.includes('manifest.json'), 'Export: Inhaltsverzeichnis manifest.json liegt im ZIP');
  const csvKunden = await mitZeit(async () => { const l = await K.exportBauen(false); const d = l.filter(x => x.name === 'daten/kunden.csv')[0]; return new TextDecoder().decode(d.daten); }, null, 60000);
  ok(String(csvKunden).includes('Familie Export') && String(csvKunden).includes(';'), 'Export: Kunden-CSV enthält den Kunden mit Semikolon-Trennung');
  const csvFormel = await p.evaluate(() => K.exportCsv([{ name: '=1+1', notiz: 'a;b' }]));
  ok(csvFormel.includes("'=1+1") && csvFormel.includes('"a;b"'), 'Export: CSV entschärft Formeln und zitiert Semikolon');
  const manifest = await mitZeit(async () => { const l = await K.exportBauen(false); const d = l.filter(x => x.name === 'manifest.json')[0]; return JSON.parse(new TextDecoder().decode(d.daten)); }, null, 60000);
  ok(manifest && manifest.tabellen && manifest.tabellen.kunden >= 1 && /Foto-/.test(manifest.nichtEnthalten || ''), 'Export: Manifest nennt Zeilenzahlen und ehrlich fehlende Foto-/Dokumentdateien');
  const xml = dateien.filter(x => x.name === 'rechnungen/RE-2026-0001.xml')[0];
  ok(!!xml && xml.groesse > 500, 'V1: Rechnung liegt als E-Rechnung (XML) im ZIP (' + (xml ? xml.groesse + ' Bytes' : 'fehlt') + ')');
  const pdf = dateien.filter(x => x.name === 'rechnungen/RE-2026-0001.pdf')[0];
  ok(!!pdf && pdf.anfang === '%PDF', 'V1: Rechnung liegt als PDF im ZIP (' + (pdf ? pdf.groesse + ' Bytes' : 'fehlt') + ')');
  const fehlerDatei = dateien.filter(x => /\.fehler\.txt$/.test(x.name));
  ok(fehlerDatei.length === 0, 'V1: Ohne Fehlerdatei im ZIP' + (fehlerDatei.length ? ': ' + fehlerDatei.map(x => x.name).join(', ') : ''));

  const zipKopf = await mitZeit(async () => { const d = K.zip(await K.exportBauen(false)); return [d[0], d[1], d[2], d[3]].join(','); }, null, 60000);
  ok(zipKopf === '80,75,3,4', 'V1: Das ZIP ist gültig (Kennung PK\\x03\\x04: ' + zipKopf + ')');

  await p.goto(BASIS + '?testmodus#/einstellungen/betrieb'); await warte(1100);
  ok((await p.evaluate(() => document.getElementById('inhalt').innerText)).includes('Ihre Daten gehören Ihnen'), 'V1: Der Satz steht auch in den Einstellungen');
  await appSchuss(p, 'V1-export');

  // Ein Tipp lädt die Datei herunter
  const dl = p.waitForEvent('download', { timeout: 20000 }).catch(() => null);
  await p.click('[data-a=export]');
  const datei = await dl;
  ok(!!datei && /kundario-export-\d{4}-\d{2}-\d{2}-\d{6}\.zip/.test(datei.suggestedFilename()), 'V1: Ein Tipp lädt „kundario-export-….zip“ herunter (' + (datei ? datei.suggestedFilename() : 'kein Download') + ')');

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
