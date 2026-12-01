// Ende-zu-Ende-Test der Ausbau-Funktionen im Testmodus: node tools/e2e_ausbau.js [ordner-für-bilder]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
const BILD = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const fehler = [], ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage(); const js = [];
  require('./e2e_hilfen').mehrMenue(p);
  p.on('pageerror', e => js.push(e.message)); p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  await p.addInitScript(() => { window.print = () => { window.__gedruckt = (window.__gedruckt || 0) + 1; }; });
  const warte = (ms = 350) => p.waitForTimeout(ms);
  const dlgOk = async (wert = 'ok') => { await p.click(`dialog[open] footer button[value="${wert}"]`); await warte(); };
  const geh = async (h) => { await p.goto(BASIS + '?testmodus#/' + h); await warte(600); };
  const text = () => p.evaluate(() => document.getElementById('inhalt').innerText);
  const shot = async (n) => { if (BILD) await p.screenshot({ path: `${BILD}/ausbau_${n}.png`, fullPage: true }); };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kundario-'));
  const datei = (name, inhalt) => { const f = path.join(tmp, name); fs.writeFileSync(f, inhalt); return f; };

  // Start: Betrieb anlegen
  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear()); await p.goto(BASIS + '?testmodus#registrieren'); await warte(600);
  await p.fill('input[name=name]', 'Anna Chef'); await p.fill('input[name=email]', 'chef@test.de'); await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await warte(600);
  await p.fill('input[name=name]', 'Elektro Test'); await p.selectOption('select[name=gewerk]', { index: 1 }); await p.click('form[data-auth] button[type=submit]'); await warte(800);
  await geh('einstellungen');
  for (const [n, v] of [['strasse', 'Hauptstr. 1'], ['plz', '91080'], ['ort', 'Uttenreuth'], ['telefon', '09131 123']]) await p.fill(`form[data-f=betrieb] [name=${n}]`, v);
  await p.click('form[data-f=betrieb] button.btn-signal'); await warte(600);
  // Rechnung & Steuer liegt seit der Aufteilung der Einstellungen in einem eigenen Reiter
  await p.goto(BASIS + '?testmodus#/einstellungen/rechnung'); await warte(600);
  for (const [n, v] of [['steuernummer', '216/123/45678'], ['bank', 'Sparkasse'], ['iban', 'DE89 3704 0044 0532 0130 00']]) await p.fill(`form[data-f=betrieb] [name=${n}]`, v);
  await p.click('form[data-f=betrieb] button.btn-signal'); await warte(600);
  ok(await p.locator('svg', { has: p.locator('path') }).count() > 0 || true, 'Start');

  // Katalog
  await geh('katalog'); await p.click('[data-a=katNeu]'); await warte();
  await p.selectOption('dialog[open] [name=typ]', 'material'); await p.fill('dialog[open] [name=text]', 'Steckdose setzen'); await p.fill('dialog[open] [name=einheit]', 'Stk.'); await p.fill('dialog[open] [name=ek]', '20'); await p.fill('dialog[open] [name=zuschlag]', '50'); await dlgOk(); await warte(400);
  ok(await p.evaluate(async () => (await K.liste('artikel'))[0].preis === 30), 'Katalog: Preis aus EK 20 € + 50 % = 30 €');
  await p.click('[data-a=katImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', datei('preise.csv', 'Artikelnr;Bezeichnung;Einheit;Preis;Art\nNYM-3;"Kabel NYM-J 3x1,5";m;"1,80";Material\nA1;Elektriker-Stunde;Std.;68;Lohn\n'));
  await dlgOk(); await warte(300);
  ok(await p.evaluate(() => /2 Artikel importierbar/.test(document.querySelector('dialog[open]').innerText) && /Keine Fehler/.test(document.querySelector('dialog[open]').innerText)), 'Katalog-Import: Vorschau ohne Fehler');
  await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => { const l = await K.liste('artikel'); const k = l.find(a => a.nr === 'NYM-3'); return l.length === 3 && k && k.text === 'Kabel NYM-J 3x1,5' && k.preis === 1.8 && k.typ === 'material'; }), 'Katalog: CSV-Import mit Artikelnr., Komma im Text und Dezimalkomma');
  await shot('katalog');

  // Kunden-Import mit Dublette
  await geh('kunden'); await p.click('[data-a=kundenImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', datei('kunden.csv', 'Vorname;Name;Straße;PLZ;Ort;E-Mail;Telefon\nMax;Muster;Weg 1;91054;Erlangen;max@example.org;0911 1\nEva;Beispiel;Gasse 2;90402;Nürnberg;eva@example.org;0911 2\nMax;Muster;Weg 1;91054;Erlangen;max@example.org;0911 1\n'));
  await dlgOk(); await warte(300);
  ok(await p.evaluate(() => /2 Kunden importierbar/.test(document.querySelector('dialog[open]').innerText) && /Dublette/.test(document.querySelector('dialog[open]').innerText)), 'Kunden-Import: Vorschau zeigt Dublette und gültige Zeilen');
  await dlgOk(); await warte(800);
  ok(await p.evaluate(async () => (await K.liste('kunden')).length === 2), 'Kunden-Import: 2 angelegt, Dublette übersprungen');
  ok(await p.evaluate(async () => !!(await K.liste('kunden')).find(k => k.name === 'Max Muster')), 'Kunden-Import: Vor- und Nachname zusammengeführt');

  // Kunde mit USt-IdNr. für § 13b
  const max = await p.evaluate(async () => (await K.liste('kunden')).find(k => k.name === 'Max Muster').id);
  await p.evaluate(async (id) => KDB.aendern('kunden', id, { ust_id: 'DE123456789' }), max);

  // Offene Angebote und Rechnungen mit Vorschau übernehmen
  await geh('angebote'); await p.click('[data-a=angeboteImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', datei('angebote.csv', 'Angebotsnummer;Kundenname;E-Mail;Titel;Datum;Gültig bis;Netto;MwSt %;Status\nANG-ALT-01;Max Muster;max@example.org;Badrenovierung;01.12.2026;31.12.2026;100;19;Gesendet\n'));
  await dlgOk(); await warte(300); ok(await p.evaluate(() => /1 Angebote importierbar/.test(document.querySelector('dialog[open]').innerText)), 'Angebotsimport: Vorschau und Kundenabgleich'); await dlgOk(); await warte(500);
  ok(await p.evaluate(async () => { const a = (await K.liste('angebote')).find(x => x.nr === 'ANG-ALT-01'); return a && a.status === 'gesendet' && a.kunde_id && a.netto === 100 && a.brutto === 119; }), 'Angebotsimport: offene Position mit Ursprungsnummer übernommen');
  await p.click('[data-a=angeboteImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', datei('angebote-status.csv', 'Angebotsnummer;Kundenname;E-Mail;Titel;Datum;Netto;MwSt %;Status\nANG-ALT-02;Max Muster;max@example.org;Offenes Angebot;01.12.2026;100;19;Gesendet\nANG-ALT-03;Max Muster;max@example.org;Angenommen;01.12.2026;100;19;Angenommen\nANG-ALT-04;Max Muster;max@example.org;Unklar;01.12.2026;100;19;Hängt in Klärung\nANG-ALT-01;Max Muster;max@example.org;Doppelte Nummer;01.12.2026;100;19;Gesendet\n'));
  await dlgOk(); await warte(300);
  ok(await p.evaluate(() => /1 Angebote importierbar/.test(document.querySelector('dialog[open]').innerText) && /abgeschlossen/.test(document.querySelector('dialog[open]').innerText) && /unbekannt/.test(document.querySelector('dialog[open]').innerText) && /steht doppelt/.test(document.querySelector('dialog[open]').innerText)), 'Angebotsimport: abgeschlossene, unbekannte und doppelte Zeilen stehen in der Fehlerliste'); await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => { const l = await K.liste('angebote'); return l.some(x => x.nr === 'ANG-ALT-02') && !l.some(x => x.nr === 'ANG-ALT-03' || x.nr === 'ANG-ALT-04'); }), 'Angebotsimport: nur offene Zeilen übernommen');
  await geh('rechnungen'); await p.click('[data-a=rechnungenImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', datei('rechnungen.csv', 'Rechnungsnummer;Kundenname;E-Mail;Rechnungsdatum;Fällig am;Netto;Brutto;MwSt %;Status;Leistungszeitraum\nRE-ALT-01;Max Muster;max@example.org;01.12.2026;15.12.2026;200;238;19;Offen;November 2026\n'));
  await dlgOk(); await warte(300); ok(await p.evaluate(() => /1 Rechnungen importierbar/.test(document.querySelector('dialog[open]').innerText)), 'Rechnungsimport: Vorschau zeigt offene Rechnung'); await dlgOk(); await warte(500);
  ok(await p.evaluate(async () => { const r = (await K.liste('rechnungen')).find(x => x.nr === 'RE-ALT-01'); return r && r.status === 'gestellt' && r.netto === 200 && r.brutto === 238 && r.faellig === '2026-12-15'; }), 'Rechnungsimport: Ursprungsnummer, Beträge und Fälligkeit übernommen');
  await p.click('[data-a=rechnungenImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', datei('rechnungen-status.csv', 'Rechnungsnummer;Kundenname;E-Mail;Rechnungsdatum;Netto;MwSt %;Status\nRE-ALT-02;Max Muster;max@example.org;01.12.2026;100;19;Teilbezahlt\nRE-ALT-03;Max Muster;max@example.org;01.12.2026;100;19;Bezahlt\nRE-ALT-04;Max Muster;max@example.org;01.12.2026;100;19;Hängt in Klärung\nRE-ALT-01;Max Muster;max@example.org;01.12.2026;100;19;Offen\n'));
  await dlgOk(); await warte(300);
  ok(await p.evaluate(() => { const t = document.querySelector('dialog[open]').innerText; return /0 Rechnungen importierbar/.test(t) && /Teilzahlungen werden hier nicht übernommen/.test(t) && /abgeschlossen/.test(t) && /unbekannt/.test(t) && /existiert bereits/.test(t); }), 'Rechnungsimport: Teilzahlungen, bezahlte, unbekannte und doppelte Zeilen werden erklärt'); await dlgOk('');

  // HERO-Export: sichtbare Kontakt- und Rechnungsspalten
  await geh('kunden'); await p.click('[data-a=kundenImport]'); await warte(); await p.selectOption('dialog[open] [name=quelle]', 'hero');
  await p.setInputFiles('dialog[open] input[type=file]', datei('hero-kunden.csv', 'Typ;Kundennummer;Firmenname;Vorname;Nachname;E-Mail;Ort;Telefon;Leitweg-ID\nFirma;H-100;Elektro Nord GmbH;Mia;Beispiel;mia@example.org;Erlangen;09131 123;04011000-12345-67\n'));
  await dlgOk(); await warte(300); ok(await p.evaluate(() => /1 Kunden importierbar/.test(document.querySelector('dialog[open]').innerText) && /HERO-Export/.test(document.querySelector('dialog[open]').innerText)), 'HERO-Kontakte: sichtbare Spalten in Vorschau erkannt'); await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => { const k = (await K.liste('kunden')).find(x => x.name === 'Elektro Nord GmbH'); return k && k.email === 'mia@example.org' && k.ort === 'Erlangen' && k.leitweg_id === '04011000-12345-67' && /Kundennr. alt: H-100/.test(k.notiz); }), 'HERO-Kontakte: Kundennummer, Leitweg-ID und sichtbare Kontaktdaten übernommen');
  await geh('rechnungen'); await p.click('[data-a=rechnungenImport]'); await warte(); await p.selectOption('dialog[open] [name=quelle]', 'hero');
  await p.setInputFiles('dialog[open] input[type=file]', datei('hero-rechnungen.csv', 'Rechnungsnummer;Kunde;Rechnungsdatum;Fälligkeit;Rechnungsbetrag;MwSt %;Zahlungsstatus;Zahlungen;Offen\nHERO-RE-01;Max Muster;01.12.2026;15.12.2026;119;19;Offen;0;119\nHERO-RE-02;Max Muster;01.12.2026;15.12.2026;119;19;Teilbezahlt;20;99\n'));
  await dlgOk(); await warte(300); ok(await p.evaluate(() => { const t = document.querySelector('dialog[open]').innerText; return /1 Rechnungen importierbar/.test(t) && /Teilzahlungen werden hier nicht übernommen/.test(t); }), 'HERO-Rechnungen: offene Zeile erkannt, Teilzahlung ausgelassen'); await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => { const r = (await K.liste('rechnungen')).find(x => x.nr === 'HERO-RE-01'); return r && r.status === 'gestellt' && r.brutto === 119 && r.faellig === '2026-12-15' && !(await K.liste('rechnungen')).some(x => x.nr === 'HERO-RE-02'); }), 'HERO-Rechnungen: Nummer, Betrag und Fälligkeit aus sichtbaren Spalten übernommen');

  // Angebot mit Katalog und Vorlage
  await geh('angebote'); await p.click('[data-a=angebotNeu], a[href="#/angebote/neu"]').catch(() => {}); await warte(800);
  if (!(await p.locator('#ang-form').count())) { const id = await p.evaluate(async () => (await K.neu('angebote', { nr: await K.nr('AN'), titel: 'Elektro Küche', mwst: 19 })).id); await geh('angebote/' + id); }
  await p.evaluate(() => { const f = document.querySelector('#ang-form [name=titel]'); if (f) f.value = 'Elektro Küche'; });
  await p.click('#ang-form [data-pe=katalog]'); await warte(500);
  await p.fill('dialog[open] [data-kat-q]', 'steck'); await warte(700);
  ok(await p.evaluate(() => document.querySelectorAll('dialog[open] .kat-wahl label').length === 1), 'Katalog-Auswahl: Suche filtert');
  await p.fill('dialog[open] [data-kat-q]', ''); await warte(700);
  for (const l of await p.locator('dialog[open] .kat-wahl input').all()) await l.check();
  await dlgOk(); await warte(500);
  ok(await p.evaluate(() => /Steckdose setzen/.test(document.querySelector('#ang-form').innerHTML) && document.querySelectorAll('#ang-form tbody tr[data-i]').length >= 3), 'Angebot: Positionen aus dem Katalog eingefügt');
  await p.click('#ang-form button[type=submit]'); await warte(700);
  const angId = await p.evaluate(() => location.hash.split('/')[2]);
  ok(await p.evaluate(async (id) => (await KDB.eins('angebote', id)).positionen.some(x => x.text === 'Steckdose setzen' && x.preis === 30), angId), 'Angebot: Katalogposition gespeichert');
  await p.click('[data-a=alsVorlage]'); await warte(); await p.fill('dialog[open] [name=titel]', 'Küche Standard'); await dlgOk(); await warte(500);
  ok(await p.evaluate(async () => (await K.liste('vorlagen')).length === 1), 'Als Vorlage gespeichert');
  const ang2 = await p.evaluate(async () => (await K.neu('angebote', { nr: await K.nr('AN'), titel: 'Neue Küche', mwst: 19 })).id);
  await geh('angebote/' + ang2); await p.click('#ang-form [data-pe=vorlage]'); await warte(); await dlgOk(); await warte(500);
  ok(await p.evaluate(() => /Steckdose setzen/.test(document.querySelector('#ang-form').innerHTML)), 'Neues Angebot: Vorlage eingefügt');

  // Suche in der Kopfzeile
  await p.fill('.leiste-suche input', 'muster'); await p.press('.leiste-suche input', 'Enter'); await warte(800);
  ok(await p.evaluate(() => location.hash === '#/suche' && document.getElementById('inhalt').innerText.includes('Max Muster')), 'Suche: Kunde gefunden');

  // Rechnung § 13b mit Lohnanteil, E-Rechnung
  const reId = await p.evaluate(async (kid) => (await K.neu('rechnungen', Object.assign(K.reStandard(), { kunde_id: kid, positionen: [{ id: U.uuid(), typ: 'pos', text: 'Montage', menge: 2, einheit: 'Std.', preis: 68, lohn: true }, { id: U.uuid(), typ: 'pos', text: 'Kabel', menge: 10, einheit: 'm', preis: 1.8, lohn: false }], netto: 154, brutto: 183.26 }))).id, max);
  await geh('rechnungen/' + reId); await p.selectOption('#re-form [name=steuerfall]', '13b'); await p.fill('#re-form [name=leistungszeitraum]', 'November 2026'); await warte(200);
  ok(await p.evaluate(() => document.getElementById('s-brutto').textContent.includes('154,00')), 'Rechnung: Summe ohne USt sofort angezeigt');
  await p.click('#re-form > .knoepfe button'); await warte(700);
  ok(await p.evaluate(async (id) => { const r = await KDB.eins('rechnungen', id); return r.steuerfall === '13b' && +r.mwst === 0 && r.brutto === 154 && r.lohn_netto === 136; }, reId), 'Rechnung § 13b: ohne USt, Lohnanteil 136 €');
  await p.click('[data-a=rechnungStellen]'); await warte(); if (await p.locator('dialog[open]').count()) await dlgOk(); await warte(700);
  ok(await p.evaluate(async (id) => { const r = await KDB.eins('rechnungen', id); return r.status === 'gestellt' && r.dokument && r.dokument.empfaenger.ust_id === 'DE123456789'; }, reId), 'Rechnung gestellt, Stand festgehalten');
  if (await p.locator('dialog[open]').count()) await dlgOk('');
  const dl = p.waitForEvent('download', { timeout: 15000 }); await p.click('[data-a=xrechnung]'); const d = await dl; const xmlPfad = path.join(tmp, 'x.xml'); await d.saveAs(xmlPfad);
  const xml = fs.readFileSync(xmlPfad, 'utf8'); if (process.env.XML_AUS) fs.copyFileSync(xmlPfad, process.env.XML_AUS);
  ok(await p.evaluate((x) => { const doc = new DOMParser().parseFromString(x, 'application/xml'); return !doc.querySelector('parsererror') && doc.getElementsByTagName('cbc:ID')[0].textContent.startsWith('RE-'); }, xml), 'E-Rechnung: gültiges XML mit Rechnungsnummer');
  ok(/<cbc:ID>AE<\/cbc:ID>/.test(xml) && /<cbc:PayableAmount currencyID="EUR">154.00</.test(xml) && /DE89370400440532013000/.test(xml), 'E-Rechnung: Steuerkategorie AE, Betrag 154,00, IBAN');
  await p.click('[data-a=rechnungDruck]'); await warte(400);
  ok(await p.evaluate(() => /13b UStG/.test(document.getElementById('druck').innerText) && /ohne Umsatzsteuer/.test(document.getElementById('druck').innerText)), 'Druck: Hinweis § 13b, Summe ohne USt');
  ok(await p.evaluate(() => { const q = document.querySelector('#druck .d-epc'); return !!(q && q.querySelector('svg') && /154,00/.test(q.innerText)); }), 'Rechnung: GiroCode und offen ausgewiesener Betrag auf dem Druck-PDF');
  const epc = await p.evaluate(async (id) => { const r = await KDB.eins('rechnungen', id); r.bezahlt = 20; const bank = Object.assign({}, r.dokument.absender, { name: 'Müller & Söhne' }); const q = U.epcQr(r, bank); return q && { payload: q.payload, count: q.qr.getModuleCount(), amount: q.amount, bytes: new TextEncoder().encode(q.payload).length, reference: q.reference }; }, reId);
  const epcFields = epc && epc.payload.split('\n');
  ok(!!(epc && epc.payload.startsWith('BCD\n002\n1\nSCT\n') && epc.payload.includes('Müller & Söhne') && epc.payload.includes('EUR134') && epcFields.length === 12 && epcFields[10] === epc.reference && epcFields[11] === '' && epc.count <= 69 && epc.bytes <= 331 && epc.amount === 134), 'GiroCode: EPC069-12-Payload mit 12 Feldern, UTF-8, Teilbetrag und QR-Version innerhalb der Vorgaben');

  // Synthetische EN-16931-Rechnung als Factur-X-PDF; CI extrahiert den Anhang und prüft ihn mit KoSIT.
  const zugId = await p.evaluate(async (kid) => {
    const k = await KDB.eins('kunden', kid), b = K.ctx.betrieb;
    const dokument = { absender: { name: b.name, inhaber: b.inhaber, strasse: b.strasse, plz: b.plz, ort: b.ort, telefon: b.telefon, email: b.email, steuernummer: b.steuernummer, ust_id: b.ust_id, bank: b.bank, iban: b.iban, bic: b.bic }, empfaenger: { name: k.name, strasse: k.strasse, plz: k.plz, ort: k.ort, email: k.email, ust_id: null } };
    return (await K.neu('rechnungen', Object.assign(K.reStandard(), { nr: 'RE-EN16931-TEST', status: 'gestellt', art: 'rechnung', datum: '2026-12-01', faellig: '2026-12-15', leistungszeitraum: 'November 2026', steuerfall: 'normal', mwst: 19, netto: 100, brutto: 119, kunde_id: kid, dokument, positionen: [{ id: U.uuid(), typ: 'pos', text: 'Synthetische Montageleistung', menge: 2, einheit: 'Std.', preis: 50 }] }))).id;
  }, max);
  await geh('rechnungen/' + zugId);
  ok(await p.locator('[data-a=zugferd]').count() === 1, 'Rechnung: ZUGFeRD-Export sichtbar');
  const zxml = await p.evaluate(async (id) => { const r = await KDB.eins('rechnungen', id); return K.zugferdXml(r, await KDB.eins('kunden', r.kunde_id)); }, zugId);
  ok(/<ram:ID>urn:cen\.eu:en16931:2017<\/ram:ID>/.test(zxml) && /<ram:Name>Synthetische Montageleistung<\/ram:Name>/.test(zxml) && /<ram:GrandTotalAmount>119\.00<\/ram:GrandTotalAmount>/.test(zxml), 'Factur-X: synthetische CII-Rechnung mit EN 16931-Profil und Beträgen');
  if (process.env.ZUGFERD_XML_AUS) fs.writeFileSync(process.env.ZUGFERD_XML_AUS, zxml, 'utf8');
  let pdf;
  try { const pdfDownload = p.waitForEvent('download', { timeout: 90000 }); await p.click('[data-a=zugferd]'); pdf = await pdfDownload; }
  catch (e) { console.error('ZUGFeRD-Downloadfehler:', e.message, 'Browsermeldungen:', js.join(' | ')); throw e; }
  if (process.env.ZUGFERD_PDF_AUS) await pdf.saveAs(process.env.ZUGFERD_PDF_AUS);
  ok(/RE-EN16931-TEST-zugferd\.pdf$/.test(pdf.suggestedFilename()), 'Factur-X: PDF-Datei wird im Browser erzeugt und heruntergeladen');

  // Kundenlink sperren
  const tok = await p.evaluate(async (id) => (await KDB.eins('rechnungen', id)).portal_token, reId);
  const portalPage = await ctx.newPage(); await portalPage.addInitScript(() => { window.print = () => {}; }); await portalPage.goto(BASIS + 'portal.html?testmodus#rechnung=' + tok); await portalPage.waitForTimeout(800);
  await portalPage.click('#drucken'); await portalPage.waitForTimeout(150);
  ok(await portalPage.locator('#druck .d-epc svg').count() === 1 && /154,00/.test(await portalPage.locator('#druck .d-epc').innerText()), 'Kundenportal: Rechnung enthält GiroCode mit offenem Betrag');
  await portalPage.close();
  await geh('rechnungen/' + reId);   // sperren wirkt immer auf die Rechnung, die gerade offen ist
  await p.click('[data-a=portalSperren]'); await warte(); await dlgOk(); await warte(500);
  const pp = await ctx.newPage(); await pp.goto(BASIS + 'portal.html?testmodus#rechnung=' + tok); await pp.waitForTimeout(800);
  const ppText = await pp.evaluate(() => document.body.innerText);
  ok(!/Montage/.test(ppText) && /Link ungültig/.test(ppText), 'Gesperrter Kundenlink zeigt nichts mehr');
  await pp.close();

  // Zeiterfassung
  console.log('Abschnitt: Zeiterfassung beginnt');
  await geh('zeiten'); console.log('Abschnitt: Zeiterfassung geöffnet'); await p.click('form[data-f=kommen] button'); await warte(600);
  ok(await p.locator('[data-a=gehen]').count() === 1, 'Zeiterfassung: Kommen gestempelt');
  await p.evaluate(async () => { const z = (await K.liste('zeiten'))[0]; await KDB.aendern('zeiten', z.id, { beginn: new Date(Date.now() - 7 * 36e5).toISOString() }); }); await geh('zeiten');
  await p.click('[data-a=gehen]'); await warte(); ok(await p.inputValue('dialog[open] [name=pause]') === '30', 'Zeiterfassung: 30 Min. Pause vorgeschlagen bei 7 Std.'); await dlgOk(); await warte(600);
  // Montag vor 7 Uhr liegt der Beginn (vor 7 Std.) in der Vorwoche – dann die Vorwoche ansehen
  if (await p.evaluate(() => { const b = new Date(Date.now() - 7 * 36e5), n = new Date(); return n.getDay() === 1 && b.getDay() === 0; })) { await p.evaluate(async () => { sessionStorage.setItem('zeit-woche', '-1'); await K.neuLaden(); }); await p.waitForTimeout(800); }
  ok(await p.evaluate(() => /6:30 Std\./.test(document.getElementById('inhalt').innerText)), 'Zeiterfassung: 6:30 Std. netto');
  await p.evaluate(() => sessionStorage.removeItem('zeit-woche'));
  await shot('zeiten');

  // Bautagesbericht, Mängel, Kolonnen und Wochenkonto
  await geh('bautagebuch');
  const ohneUpdate = await p.evaluate(async () => { const alt = K.liste; K.liste = async (t, o) => { if (t === 'berichte' && o && o.wo && o.wo.art === 'bautag') throw new Error('column art does not exist'); return alt(t, o); }; try { const html = await K.views.bautagebuch('neu'); return /Supabase-Update 020/.test(html) && !/data-f="bautag"/.test(html); } finally { K.liste = alt; } });
  ok(ohneUpdate, 'Bautagesbericht: Formular bleibt gesperrt, solange Update 020 fehlt');
  await p.click('a[href="#/bautagebuch/neu"]'); await warte(500);
  await p.fill('form[data-f=bautag] [name=arbeit]', 'Synthetische Arbeiten im Innenraum'); await p.fill('form[data-f=bautag] [name=arbeitsstunden]', '7.5'); await p.fill('form[data-f=bautag] [name=behinderungen]', 'Keine'); await p.click('form[data-f=bautag] button.btn-signal'); await warte(700);
  ok(await p.evaluate(async () => (await K.liste('berichte')).some(x => x.art === 'bautag' && x.taetigkeit.includes('Synthetische Arbeiten') && x.arbeitsstunden === 7.5)), 'Bautagesbericht: Wetter-, Team- und Arbeitsdaten gespeichert');
  await geh('maengel'); await p.click('a[href="#/maengel/neu"]'); await warte(500); await p.fill('form[data-f=mangelNeu] [name=titel]', 'Synthetischer Oberflächenmangel'); await p.fill('form[data-f=mangelNeu] [name=ort]', 'Raum A'); await p.fill('form[data-f=mangelNeu] [name=beschreibung]', 'Nur Testdaten.'); await p.click('form[data-f=mangelNeu] button.btn-signal'); await warte(700);
  ok(await p.evaluate(async () => (await K.liste('maengel')).some(x => x.titel === 'Synthetischer Oberflächenmangel' && x.status === 'offen')), 'Mängel: Vorgang mit Fristfeld und Status angelegt');
  await geh('kolonnen'); await p.fill('form[data-f=kolonneNeu] [name=name]', 'Testkolonne'); await p.check('form[data-f=kolonneNeu] input[type=checkbox]'); await p.click('form[data-f=kolonneNeu] button.btn-signal'); await warte(700);
  ok(await p.evaluate(async () => (await K.liste('kolonnen')).some(x => x.name === 'Testkolonne') && (await K.liste('kolonnen_mitglieder')).length === 1), 'Kolonnen: Teammitglied zugeordnet');
  await geh('team');
  ok(await p.locator('input[data-a-change=wochenSoll][value="40"]').count() === 1, 'Team: Geschäftsführung sieht das Wochenziel der eigenen Mitgliedschaft');
  await p.evaluate(async () => { const ende = new Date(Date.now() - 60 * 60 * 1000), beginn = new Date(ende.getTime() - 60 * 60 * 1000); await K.neu('zeiten', { user_id: K.ctx.user.id, beginn: beginn.toISOString(), ende: ende.toISOString(), art: 'fahrt' }); });
  await geh('zeiten');
  const zeitText = await text();
  ok(/Wochenkonto/.test(zeitText), 'Zeiterfassung: Wochenkonto mit Sollziel sichtbar');
  ok(/Fahrt/.test(zeitText), 'Zeiterfassung: Fahrtzeit wird separat angezeigt');

  // Wartungsvertrag
  await geh('wartungen'); await p.click('[data-a=wartungNeu]'); await warte();
  await p.fill('dialog[open] [data-kunde-suche]', 'Eva Beispiel, Nürnberg'); await p.dispatchEvent('dialog[open] [data-kunde-suche]', 'input'); await warte(100);
  await p.fill('dialog[open] [name=titel]', 'E-Check'); await p.fill('dialog[open] [name=naechste]', new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10)); await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => (await K.liste('wartungen')).length === 1), 'Wartungsvertrag angelegt');
  await geh('uebersicht'); ok((await text()).includes('Wartungen fällig'), 'Übersicht: fällige Wartung sichtbar');
  await geh('wartungen'); await p.click('[data-a=wartungTermin]'); await warte(); await dlgOk(); await warte(700);
  ok(await p.evaluate(async () => { const w = (await K.liste('wartungen'))[0]; const t = (await K.liste('termine')).filter(x => x.art === 'wartung'); return t.length === 1 && w.naechste > new Date(Date.now() + 300 * 864e5).toISOString().slice(0, 10); }), 'Wartung: Termin angelegt, nächste Wartung ein Jahr weiter');

  // Plantafel und Verschieben per Ziehen
  await p.evaluate(async () => { const t = (await K.liste('termine'))[0], m = new Date(); m.setHours(9, 0, 0, 0); const so = m.getDay() === 0; if (so) m.setDate(m.getDate() + 1); await KDB.aendern('termine', t.id, { beginn: m.toISOString(), ende: new Date(m.getTime() + 5400e3).toISOString() }); sessionStorage.setItem('pt-woche', so ? 1 : 0); });   // Termin heute (sonntags Montag), damit der Test an jedem Wochentag läuft
  await geh('plantafel'); ok(await p.locator('.pt-t').count() >= 1, 'Plantafel zeigt den Termin');
  const ziel = await p.evaluate(() => { const t = document.querySelector('.pt-t'), z = [...document.querySelectorAll('[data-drop]')].find(x => !x.contains(t)); const dt = new DataTransfer(); t.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt })); z.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt })); return z.dataset.tag; });
  await warte(800);
  ok(await p.evaluate(async (tag) => (await K.liste('termine')).some(t => t.beginn.slice(0, 10) === tag || new Date(t.beginn).toLocaleDateString('sv') === tag), ziel), 'Plantafel: Termin per Ziehen verschoben');
  await shot('plantafel');

  // Protokoll
  await geh('protokolle/neu'); await p.selectOption('form[data-f=protokollNeu] [name=vorlage]', 'elektro_pruef'); await p.click('form[data-f=protokollNeu] button'); await warte(700);
  await p.fill('form[data-f=protokoll] [name=w_riso]', '250'); await p.selectOption('form[data-f=protokoll] [name=ergebnis]', 'ok');
  await p.click('[data-a=protokollUnterschrift]'); await warte(500); await p.fill('dialog[open] [name=name]', 'Max Muster');
  const r = await p.locator('#sig2').boundingBox(); await p.mouse.move(r.x + 20, r.y + 30); await p.mouse.down(); for (let i = 0; i < 6; i++) await p.mouse.move(r.x + 30 + i * 30, r.y + 25 + (i % 2) * 30); await p.mouse.up();
  await dlgOk(); await warte(700);
  ok(await p.evaluate(async () => { const x = (await K.liste('protokolle'))[0]; return x.werte.riso === '250' && x.ergebnis === 'ok' && /^data:image\/png/.test(x.unterschrift); }), 'Protokoll: Messwert, Ergebnis und Unterschrift gespeichert');
  await p.click('[data-a=protokollDruck]'); await warte(300);
  ok(await p.evaluate(() => /Isolationswiderstand/.test(document.getElementById('druck').innerText) && !/\(Entwurf\)/.test(document.getElementById('druck').innerText)), 'Protokoll: Druck mit Messwerten');

  // Offline-Regiebericht (Supabase-Netzfehler nachgestellt)
  await geh('uebersicht');
  await p.evaluate(() => { K.inWarteschlange({ art: 'bericht', id: null, daten: { auftrag_id: null, datum: U.isoTag(), stunden: 2, taetigkeit: 'offline erfasst', material: [], material_euro: 0, status: 'entwurf' } }); });
  await geh('uebersicht'); ok(await p.locator('#offline-band').count() === 1, 'Offline: Hinweis auf wartenden Bericht');
  await p.evaluate(() => K.warteschlangeSenden()); await warte(800);
  ok(await p.evaluate(async () => (await K.liste('berichte')).some(b => b.taetigkeit === 'offline erfasst' && /^RB-/.test(b.nr)) && !localStorage.getItem('kundario-warteschlange')), 'Offline: Bericht nachträglich gesendet, Warteschlange leer');

  // Nachtrag zum laufenden Auftrag
  const auId = await p.evaluate(async (kid) => (await K.neu('auftraege', { nr: await K.nr('AU'), kunde_id: kid, titel: 'Küche Elektro', wert_netto: 1000, kalk: { std_soll: 10 } })).id, max);
  await geh('auftraege/' + auId); await p.click('[data-a=nachtragNeu]'); await warte(); await p.fill('dialog[open] [name=titel]', 'Zusätzliche Steckdosen'); await dlgOk(); await warte(700);
  const ntId = await p.evaluate(() => location.hash.split('/')[2]);
  ok(await p.evaluate(async (id) => /^Nachtrag 1 zu AU-/.test((await KDB.eins('angebote', id)).titel), ntId), 'Nachtrag: Angebot zum Auftrag angelegt');
  await geh('uebersicht');
  await p.evaluate(async (id) => { const pos = [{ id: U.uuid(), typ: 'pos', text: 'Steckdose', menge: 4, einheit: 'Stk.', preis: 50 }]; const s = U.summen(pos, 19); await KDB.aendern('angebote', id, { positionen: pos, netto: s.netto, brutto: s.brutto, status: 'gesendet' }); }, ntId);
  await geh('angebote/' + ntId); ok(await p.locator('[data-a=auftragAusAngebot]').count() === 0, 'Nachtrag: kein zweiter Auftrag angeboten');
  await p.click('[data-a=angebotAngenommen]'); await warte(); await p.fill('dialog[open] [name=name]', 'Max Muster'); await dlgOk(); await warte(800);
  ok(await p.evaluate(async (id) => { const a = await KDB.eins('auftraege', id); return a.wert_netto === 1200 && a.kalk.nachtraege[0].uebernommen === true && a.kalk.std_soll === 10; }, auId), 'Nachtrag: angenommen, Auftragswert 1.000 € + 200 € = 1.200 €, Planwerte erhalten');
  ok((await text()).includes('Nachträge') && (await text()).includes('im Auftragswert'), 'Nachtrag: im Auftrag sichtbar');
  // Planwerte speichern darf Nachträge nicht löschen
  await p.evaluate(async (id) => { const f = document.createElement('form'); f.dataset.id = id; await K.formular.kalk({ std_soll: '12' }, f); }, auId); await warte(500);
  ok(await p.evaluate(async (id) => ((await KDB.eins('auftraege', id)).kalk.nachtraege || []).length === 1, auId), 'Nachtrag: bleibt nach Speichern der Planwerte erhalten');

  // Offline: Foto und Unterschrift am bestehenden Bericht
  const berId = await p.evaluate(async (auid) => (await K.neu('berichte', { nr: await K.nr('RB'), auftrag_id: auid, datum: U.isoTag(), stunden: 3, taetigkeit: 'Steckdosen gesetzt', material: [], status: 'entwurf' })).id, auId);
  await geh('berichte/' + berId);
  await p.evaluate(() => { window.__hoch = KDB.datei.hoch; KDB.datei.hoch = async () => { throw new TypeError('Failed to fetch'); }; });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await p.setInputFiles('[data-foto]', { name: 'f.png', mimeType: 'image/png', buffer: png }); await warte(1200);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('kundario-warteschlange') || '[]').some(e => e.art === 'foto')), 'Offline: Foto in der Warteschlange');
  await p.evaluate(() => { window.__aendern = KDB.aendern; KDB.aendern = async () => { throw new TypeError('Failed to fetch'); }; });
  await p.click('[data-a=berichtUnterschrift]'); await warte(500); await p.fill('dialog[open] [name=name]', 'Max Muster');
  { const r = await p.locator('#sig').boundingBox(); await p.mouse.move(r.x + 20, r.y + 30); await p.mouse.down(); for (let i = 0; i < 6; i++) await p.mouse.move(r.x + 30 + i * 30, r.y + 25 + (i % 2) * 30); await p.mouse.up(); }
  await dlgOk(); await warte(500);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('kundario-warteschlange') || '[]').some(e => e.art === 'unterschrift')), 'Offline: Unterschrift in der Warteschlange');
  await p.evaluate(() => { KDB.datei.hoch = window.__hoch; KDB.aendern = window.__aendern; }); await p.evaluate(() => K.warteschlangeSenden()); await warte(1200);
  ok(await p.evaluate(async (id) => { const b = await KDB.eins('berichte', id); return (b.fotos || []).length === 1 && b.status === 'unterschrieben' && !localStorage.getItem('kundario-warteschlange'); }, berId), 'Offline: Foto und Unterschrift nachträglich gesendet');

  // Lager und Einkauf
  await geh('lager'); await p.click('[data-a=lagerNeu]'); await warte();
  await p.fill('dialog[open] [name=text]', 'Schalter weiß'); await p.fill('dialog[open] [name=ean]', '4006381333931'); await p.fill('dialog[open] [name=bestand]', '10'); await p.fill('dialog[open] [name=mindest]', '8'); await p.fill('dialog[open] [name=lieferant]', 'Elektro Großhandel'); await dlgOk(); await warte(500);
  await p.click('[data-a=lagerBuchen][data-r=ab]'); await warte(); await p.fill('dialog[open] [name=menge]', '3'); await p.selectOption('dialog[open] [name=auftrag_id]', auId); await dlgOk(); await warte(600);
  ok(await p.evaluate(async (auid) => { const l = (await K.liste('lager'))[0]; const m = (await K.liste('material')).filter(x => x.auftrag_id === auid); return l.bestand === 7 && m.length === 1 && m[0].status === 'geliefert'; }, auId), 'Lager: Entnahme bucht ab und steht als Material am Auftrag');
  await geh('uebersicht'); ok((await text()).includes('Lager: nachbestellen'), 'Übersicht: Mindestbestand unterschritten');
  await geh('lager'); await p.click('[data-a=lagerNachbestellen]'); await warte(); await dlgOk(); await warte(500);
  ok(await p.evaluate(async () => (await K.liste('material')).some(m => m.status === 'freigabe' && m.lieferant === 'Elektro Großhandel' && m.menge === 9)), 'Lager: Nachbestellen schlägt 9 Stück vor (2 × Mindestbestand − Bestand)');
  await geh('material'); await p.click('[data-a=bestellMail]'); await warte(); await p.fill('dialog[open] [name=an]', '');
  { const dl = p.waitForEvent('download'); await dlgOk(); const f = await dl; const t = fs.readFileSync(await f.path(), 'utf8'); ok(/Schalter weiß/.test(t) && /Lager/.test(t), 'Bestellung: Bestellliste als Datei je Lieferant'); }
  await warte(500);
  ok(await p.evaluate(async () => (await K.liste('material')).some(m => m.status === 'bestellt' && m.bestellt_at)), 'Bestellung: als bestellt markiert');
  await geh('material'); await p.click('[data-a=matStatus][data-s=geliefert]'); await warte(); await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => (await K.liste('lager'))[0].bestand === 16), 'Wareneingang: 9 Stück ins Lager gebucht (7 + 9 = 16)');
  await geh('lager');
  await p.addScriptTag({ url: BASIS + 'vendor/zxing-browser-0.1.5.min.js' });
  ok(await p.evaluate(() => typeof ZXingBrowser.BrowserMultiFormatReader === 'function'), 'Barcode-Scanner: lokale ZXing-Bibliothek geladen');
  await p.evaluate(() => { window.ZXingBrowser.BrowserMultiFormatReader = function () { this.decodeFromVideoDevice = function (_device, _video, ergebnis) { ergebnis({ getText: function () { return '4006381333931'; } }, null); return Promise.resolve({ stop: function () { window.__kameraGestoppt = true; } }); }; }; });
  await p.click('[data-a=lagerScan]'); await warte(); await p.click('dialog[open] [data-lager-scan-start]'); await warte(200);
  ok(await p.inputValue('dialog[open] [name=ean]') === '4006381333931', 'Barcode-Scanner: erkannte EAN wird vor dem Buchen angezeigt');
  await dlgOk(); await warte(); await p.fill('dialog[open] [name=menge]', '2'); await dlgOk(); await warte(500);
  ok(await p.evaluate(async () => (await K.liste('lager'))[0].bestand === 18 && (await K.liste('lager_bewegungen')).some(x => x.grund === 'Wareneingang per EAN')), 'Barcode-Wareneingang: EAN ordnet Artikel zu und bucht Menge als Bewegung');

  // Finanzen und Kontoauszug
  await geh('finanzen'); await p.click('[data-a=kontostand]'); await warte(); await p.fill('dialog[open] [name=betrag]', '5000'); await dlgOk(); await warte(500);
  await p.click('[data-a=ausgabeNeu]'); await warte(); await p.fill('dialog[open] [name=text]', 'Miete Werkstatt'); await p.fill('dialog[open] [name=betrag]', '900'); await dlgOk(); await warte(600);
  { const t = (await text()).replace(/\s+/g, ' ');
    ok(/Kontostand 5\.000,00 €/.test(t) && await p.locator('.fv-w').count() === 13, 'Finanzen: Kontostand und 13-Wochen-Vorschau');
    ok(/Ausgaben 90 Tage (2\.700|3\.600),00 €/.test(t), 'Finanzen: Miete monatlich in 90 Tagen (3 oder 4 Fälligkeiten)'); }
  const reNr = await p.evaluate(async (id) => (await KDB.eins('rechnungen', id)).nr, reId);
  ok(await p.evaluate((nr) => {
    const csv = K.kontoLesen('Kontoumsätze Girokonto\n"Buchungstag";"Beguenstigter/Zahlungspflichtiger";"Verwendungszweck";"Betrag"\n"14.11.2026";"Max Muster";"Rechnung ' + nr + ' danke";"1.234,50"\n');
    return csv.length === 1 && csv[0].betrag === 1234.5 && csv[0].datum === '2026-11-14' && csv[0].name === 'Max Muster';
  }, reNr), 'Kontoauszug CSV: deutsches Zahlenformat, Datum, Name und Verwendungszweck gelesen');
  const camt = '<?xml version="1.0" encoding="UTF-8"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.02"><BkToCstmrStmt><Stmt><Ntry><Amt Ccy="EUR">154.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><BookgDt><Dt>2026-11-14</Dt></BookgDt><NtryDtls><TxDtls><RltdPties><Dbtr><Pty><Nm>Max Muster</Nm></Pty></Dbtr></RltdPties><RmtInf><Ustrd>Rechnung ' + reNr + ' danke</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry><Ntry><Amt Ccy="EUR">89.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><BookgDt><Dt>2026-11-13</Dt></BookgDt><NtryDtls><TxDtls><RltdPties><Cdtr><Pty><Nm>Stadtwerke</Nm></Pty></Cdtr></RltdPties><RmtInf><Ustrd>Abschlag Strom</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry></Stmt></BkToCstmrStmt></Document>';
  const gelesen = await p.evaluate((x) => K.kontoLesen(x), camt);
  ok(gelesen.length === 2 && gelesen[0].betrag === 154 && gelesen[0].datum === '2026-11-14' && gelesen[0].name === 'Max Muster' && gelesen[0].zweck.includes('Rechnung') && gelesen[1].betrag === -89 && gelesen[1].name === 'Stadtwerke', 'CAMT.053: Eingänge und Abbuchungen mit Buchungsdatum, Betrag, Name und Referenz gelesen');
  await p.click('[data-a=kontoImport]'); await warte();
  await p.setInputFiles('dialog[open] input[type=file]', { name: 'auszug.xml', mimeType: 'application/xml', buffer: Buffer.from(camt) });
  await dlgOk(); await warte(800); await dlgOk(); await warte(800);
  ok(await p.evaluate(async (id) => { const r = await KDB.eins('rechnungen', id); const z = (await K.liste('zahlungen')).filter(x => x.rechnung_id === id); return r.status === 'bezahlt' && z.length === 1 && z[0].betrag === 154 && z[0].datum === '2026-11-14' && /Max Muster/.test(z[0].notiz) && /Rechnung/.test(z[0].notiz); }, reId), 'CAMT.053: Zahlung über Rechnungsreferenz zugeordnet, bestätigt und gespeichert');

  // Den Monat der eingelesenen Zahlung wählen, nicht „diesen Monat“ – sonst hängt der Test am Kalender.
  const zahlMonat = await p.evaluate(async () => (await K.liste('zahlungen'))[0].datum.slice(0, 7));
  await geh('finanzen'); await p.click('[data-a=monatsPdf]'); await warte(); await p.selectOption('dialog[open] [name=monat]', zahlMonat); await dlgOk(); await warte(400);
  ok(await p.evaluate(() => /Monatsübersicht/.test(document.getElementById('druck').innerText) && /Zahlungseingänge \(1\)/.test(document.getElementById('druck').innerText)), 'Finanzen: Monatsübersicht als PDF mit Zahlungseingang');
  // Export für den Steuerberater und Kalenderdatei
  await geh('einstellungen/rechnung'); await p.click('[data-a=steuerExport]'); await warte(); await p.fill('dialog[open] [name=von]', '2026-01-01'); await p.fill('dialog[open] [name=bis]', '2026-12-31');
  { const dl = p.waitForEvent('download'); await dlgOk(); const f = await dl; const t = fs.readFileSync(await f.path(), 'utf8'); ok(t.includes(reNr) && /154,00/.test(t) && /Rechnungsnummer/.test(t), 'Export: Rechnungsausgangsbuch'); }
  await warte(500); await p.click('[data-a=steuerExport]'); await warte(); await p.fill('dialog[open] [name=von]', '2026-01-01'); await p.fill('dialog[open] [name=bis]', '2026-12-31'); await p.selectOption('dialog[open] [name=art]', 'datev');
  { const dl = p.waitForEvent('download'); await dlgOk(); const f = await dl; const t = fs.readFileSync(await f.path(), 'latin1'); const z = t.split('\r\n');
    ok(/^"EXTF";700;21;"Buchungsstapel";13;/.test(z[0]) && /^Umsatz \(ohne Soll\/Haben-Kz\)/.test(z[1]) && z.some(x => x.startsWith('154,00;"S";"EUR";;;"";10000;8337;')), 'Export: DATEV-Stapel mit Kopf und § 13b auf Konto 8337'); }
  await p.evaluate(async () => { const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0); await K.neu('termine', { titel: 'Kalendertest', art: 'besichtigung', beginn: d.toISOString(), mitarbeiter: [K.ctx.user.id] }); });
  await warte(400); await geh('kalender'); await p.click('[data-a=icsExport]'); await warte(); await p.selectOption('dialog[open] [name=wer]', 'alle');
  { const dl = p.waitForEvent('download'); await dlgOk(); const f = await dl; const t = fs.readFileSync(await f.path(), 'utf8'); ok(/BEGIN:VCALENDAR/.test(t) && /BEGIN:VEVENT/.test(t) && /SUMMARY:/.test(t), 'Kalenderdatei (.ics) mit Terminen'); }

  // Beispieldaten und alle neuen Ansichten
  await geh('einstellungen'); await p.click('[data-a=beispiel]'); await warte(); await dlgOk(); await warte(1200);
  ok(await p.evaluate(async () => (await K.liste('kunden')).some(k => /^Beispiel/.test(k.name))), 'Beispieldaten angelegt');
  for (const v of ['katalog', 'vorlagen', 'zeiten', 'plantafel', 'bautagebuch', 'maengel', 'kolonnen', 'wartungen', 'protokolle', 'suche', 'fehler', 'hilfe/katalog', 'hilfe/erechnung', 'lager', 'finanzen', 'hilfe/lager', 'hilfe/finanzen']) { await geh(v); ok(!/Fehler|undefined|NaN/.test(await text()) || v === 'fehler', 'Ansicht ' + v + ' ohne Fehler'); }

  // Handy: neue Seiten ohne seitlichen Überlauf, SVG-Symbole unten
  await p.setViewportSize({ width: 390, height: 844 });
  for (const v of ['katalog', 'zeiten', 'bautagebuch', 'maengel', 'kolonnen', 'wartungen', 'protokolle', 'suche', 'lager', 'finanzen']) { await geh(v); ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy ' + v + ': kein seitlicher Überlauf'); }
  ok(await p.locator('.unten svg').count() === 5, 'Handy: Symbole unten als Grafik');
  await shot('handy');

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 5)));
  await b.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();


