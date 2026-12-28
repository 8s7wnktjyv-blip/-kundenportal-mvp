// Geldfluss ehrlich: Rechnungsreife ohne falsche Blocker, Entwurfs-Schutz,
// Heute ohne Doppelzählung, Geldkalender-Töpfe, Offline-Queue ohne Datenverlust.
// node tools/e2e_geldfluss.js
const { chromium } = require('playwright');
const fs = require('fs');
const BASIS = process.env.BASIS || 'http://localhost:8765/';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
  const fehler = [], js = [];
  const ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  page.on('pageerror', e => js.push(e.message));
  page.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  page.on('dialog', d => d.accept());
  const warte = (ms = 400) => page.waitForTimeout(ms);
  const text = async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  const shot = async (name) => { if (!SCREENSHOT_DIR) return; fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); await page.screenshot({ path: SCREENSHOT_DIR + '/' + name + '-iphone-390x844.png' }); };
  try {
    await page.goto(BASIS + 'app/?testmodus#registrieren'); await page.evaluate(() => localStorage.clear());
    await page.goto(BASIS + 'app/?testmodus#registrieren'); await warte(600);
    await page.fill('input[name=name]', 'Anna Chef'); await page.fill('input[name=email]', 'chef@test.de');
    await page.fill('input[name=pw]', 'geheim123'); await page.check('input[name=agb]');
    await page.click('form[data-auth] button[type=submit]'); await warte(600);
    await page.fill('input[name=name]', 'Malerbetrieb Test');
    await page.selectOption('select[name=gewerk]', 'Maler und Lackierer');
    await page.click('form[data-auth] button[type=submit]'); await warte(900);
    ok(await page.locator('.nav a[data-v=anfragen]').count() === 1, 'App: Cockpit sichtbar');

    const ids = await page.evaluate(async () => {
      const heute = U.isoTag(), vor = (t) => U.plusTage(null, -t), nach = (t) => U.plusTage(null, t);
      const kunde = await K.neu('kunden', { name: 'Familie Huber' });
      const neuKunde = await K.neu('kunden', { name: 'Neuer Kunde' });
      // Reine Arbeitsleistung: Angebot angenommen, Bericht unterschrieben, Zeiten da –
      // aber KEIN Material und KEINE Fotos. Darf „bereit“ nicht blockieren.
      const angebot = await K.neu('angebote', { kunde_id: kunde.id, nr: 'AN-1', status: 'angenommen', netto: 5000 });
      const auftrag = await K.neu('auftraege', { kunde_id: kunde.id, angebot_id: angebot.id, titel: 'Nur Arbeitsleistung', status: 'abgeschlossen', wert_netto: 5000 });
      await K.neu('berichte', { auftrag_id: auftrag.id, nr: 'RB-1', status: 'unterschrieben', stunden: 10, material_euro: 0, fotos: [], taetigkeit: 'Streichen', datum: vor(2) });
      // Auftrag mit offenem Rechnungsentwurf
      const auftrag2 = await K.neu('auftraege', { kunde_id: kunde.id, titel: 'Mit Entwurf', status: 'abgeschlossen', wert_netto: 3000 });
      await K.neu('berichte', { auftrag_id: auftrag2.id, nr: 'RB-2', status: 'unterschrieben', stunden: 5, material_euro: 100, fotos: ['x'], taetigkeit: 'Lackieren', datum: vor(2) });
      const entwurf = await K.neu('rechnungen', { kunde_id: kunde.id, auftrag_id: auftrag2.id, nr: 'ENTWURF-1', art: 'schluss', status: 'entwurf', netto: 3000, brutto: 3570, datum: heute });
      // Abgeschlossen ohne Auftragswert
      const auftrag3 = await K.neu('auftraege', { kunde_id: kunde.id, titel: 'Ohne Wert', status: 'abgeschlossen', wert_netto: 0 });
      await K.neu('berichte', { auftrag_id: auftrag3.id, nr: 'RB-3', status: 'unterschrieben', stunden: 3, material_euro: 0, fotos: [], taetigkeit: 'Ausbessern', datum: vor(1) });
      // Geldkalender: Huber zahlt 10 Tage nach Fälligkeit (1 Zahlung = unsicher),
      // offene Rechnung schon überfällig + erwartet vergangen; neuer Kunde ohne Historie fällig in 5 Tagen.
      const alt = await K.neu('rechnungen', { kunde_id: kunde.id, nr: 'RE-1', art: 'rechnung', status: 'bezahlt', netto: 1000, brutto: 1190, datum: vor(40), faellig: vor(30) });
      await K.neu('zahlungen', { rechnung_id: alt.id, betrag: 1190, datum: vor(20) });
      // Abschlag früh gezahlt darf den Median nicht verfälschen
      const abs = await K.neu('rechnungen', { kunde_id: kunde.id, nr: 'RE-A', art: 'abschlag', status: 'bezahlt', netto: 500, brutto: 595, datum: vor(50), faellig: vor(10) });
      await K.neu('zahlungen', { rechnung_id: abs.id, betrag: 595, datum: vor(49) });
      await K.neu('rechnungen', { kunde_id: kunde.id, nr: 'RE-2', art: 'rechnung', status: 'gestellt', netto: 2000, brutto: 2380, datum: vor(25), faellig: vor(15) });
      await K.neu('rechnungen', { kunde_id: neuKunde.id, nr: 'RE-3', art: 'rechnung', status: 'gestellt', netto: 500, brutto: 595, datum: heute, faellig: nach(5) });
      await K.neu('rechnungen', { kunde_id: kunde.id, nr: 'RE-4', art: 'rechnung', status: 'gestellt', netto: 100, brutto: 119, datum: heute });
      return { auftrag: auftrag.id, auftrag2: auftrag2.id, entwurf: entwurf.id };
    });

    // Reine Logik-Prüfungen
    const logik = await page.evaluate(async (ids) => {
      const au = await window.KDB.eins('auftraege', ids.auftrag);
      const ber = await K.liste('berichte', { wo: { auftrag_id: ids.auftrag } });
      const rr = K.rechnungsreife(au, { angebot: { nr: 'AN-1', status: 'angenommen' }, berichte: ber, zeiten: [], material: [], rechnungen: [], dokumente: [] });
      const punkte = await K.heutePunkte();
      return {
        bereit: rr.bereit, hinweise: rr.hinweise.map(s => s.key), fehlt: rr.fehltVorRechnung.length,
        berichtPunkte: punkte.filter(x => x.verb === 'Bericht abrechnen').length,
        rrPunkte: punkte.filter(x => /Rechnung stellen|Rechnungsentwurf stellen|Auftragswert eintragen/.test(x.verb)).map(x => x.verb),
        badge: punkte.filter(x => x.stufe === 'kritisch' || x.stufe === 'heute').length
      };
    }, ids);
    ok(logik.bereit === true, 'Rechnungsreife: bereit trotz fehlendem Material/Fotos (reine Arbeitsleistung)');
    ok(logik.hinweise.includes('material') && logik.hinweise.includes('fotos') && logik.fehlt === 0, 'Rechnungsreife: Material/Fotos nur Prüf-Hinweise');
    ok(logik.berichtPunkte === 0, 'Heute: kein doppelter Bericht-Punkt neben Rechnungsreife-Punkten');
    ok(logik.rrPunkte.includes('Rechnung stellen') && logik.rrPunkte.includes('Rechnungsentwurf stellen') && logik.rrPunkte.includes('Auftragswert eintragen'),
      'Heute: Rechnung stellen + Entwurf stellen + Wert eintragen (' + logik.rrPunkte.join(', ') + ')');

    await page.goto(BASIS + 'app/?testmodus#/uebersicht'); await page.reload(); await warte(1500);
    let t = await text();
    ok(t.includes('Rechnungsentwurf stellen') && t.includes('Auftragswert eintragen'), 'Übersicht: Entwurfs- und Wert-Punkt sichtbar');
    const badge = await page.evaluate(() => { const b = document.querySelector('[data-badge]:not([hidden])'); return b ? b.textContent.trim() : null; });
    ok(badge === String(logik.badge), 'Badge = Heute-Punkte ohne Doppelzählung (' + badge + ' = ' + logik.badge + ')');
    await shot('geldfluss-uebersicht');

    await page.goto(BASIS + 'app/?testmodus#/auftraege/' + ids.auftrag); await warte(1000);
    t = await text();
    ok(t.includes('bereit für die Rechnung') && t.includes('blockiert die Rechnung nicht'), 'Auftrag: bereit + ehrlicher Prüf-Hinweis');
    await shot('geldfluss-auftrag-bereit');

    await page.goto(BASIS + 'app/?testmodus#/auftraege/' + ids.auftrag2); await warte(1000);
    t = await text();
    ok(t.includes('Rechnungsentwurf vorhanden') && t.includes('Keine zweite Rechnung anlegen'), 'Auftrag mit Entwurf: Schutz statt zweiter Rechnung');
    await shot('geldfluss-auftrag-entwurf');

    await page.goto(BASIS + 'app/?testmodus#/finanzen'); await warte(1000);
    t = await text();
    ok(t.includes('Geldkalender') && t.includes('sollte nach bisherigem Zahlungsverhalten schon'), 'Geldkalender: Topf „schon erwartet, noch offen“');
    ok(t.includes('ohne Zahlungshistorie bis dahin fällig'), 'Geldkalender: Topf „neu, fällig, kein Datum“');
    ok(t.includes('erwartet war am') && t.includes('noch offen'), 'Geldkalender: vergangene Erwartung ehrlich benannt');
    ok(t.includes('noch unsicher, wenige Zahlungen'), 'Geldkalender: 1 Zahlung = unsicher gekennzeichnet');
    ok(t.includes('ohne Fälligkeitsdatum nicht schätzbar'), 'Geldkalender: fehlende Fälligkeit ehrlich benannt (nicht „neu“)');
    ok(!/10 Tage nach Fälligkeit/.test(t) === false, 'Geldkalender: Median 10 Tage, Abschlag verfälscht nicht');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Finanzen: kein seitlicher Überlauf bei 390 px');
    await shot('geldfluss-finanzen');

    // Offline-Warteschlange: Fehler verwirft nichts, fremder Benutzer bleibt, Dedupe
    const ws = await page.evaluate(async () => {
      localStorage.removeItem('kundario-warteschlange');
      K.inWarteschlange({ art: 'bericht', id: 'b1', daten: { stunden: 1 } });
      K.inWarteschlange({ art: 'bericht', id: 'b1', daten: { stunden: 2 } });
      const nachDedupe = JSON.parse(localStorage.getItem('kundario-warteschlange') || '[]');
      localStorage.setItem('kundario-warteschlange', JSON.stringify([{ art: 'unbekannt', id: 'x1', zeit: new Date().toISOString(), user: K.ctx.user.id }]));
      await K.warteschlangeSenden();
      const nachFehler = JSON.parse(localStorage.getItem('kundario-warteschlange') || '[]');
      localStorage.setItem('kundario-warteschlange', JSON.stringify([{ art: 'foto', id: 'b1', daten: 'data:image/jpeg;base64,xx', zeit: new Date().toISOString(), user: 'anderer-benutzer' }]));
      await K.warteschlangeSenden();
      const nachFremd = JSON.parse(localStorage.getItem('kundario-warteschlange') || '[]');
      K.offlineBand();
      const band = (document.getElementById('offline-band') || {}).textContent || '';
      localStorage.removeItem('kundario-warteschlange'); K.offlineBand();
      return { dedupe: nachDedupe.length, dedupeStunden: nachDedupe[0] && nachDedupe[0].daten.stunden,
        fehlerBleibt: nachFehler.length, versuche: nachFehler[0] && nachFehler[0].versuche,
        fremdBleibt: nachFremd.length, band };
    });
    ok(ws.dedupe === 1 && ws.dedupeStunden === 2, 'Offline: Bericht nur einmal, neuester Stand gewinnt');
    ok(ws.fehlerBleibt === 1 && ws.versuche === 1, 'Offline: Fehler verwirft Eintrag nicht, Versuch gezählt');
    ok(ws.fremdBleibt === 1 && /anderem Benutzer|anderen Benutzer/.test(ws.band), 'Offline: fremder Eintrag bleibt + Band erklärt es');
  } catch (e) {
    ok(false, 'Ablauf abgebrochen: ' + (e && e.message ? e.message.split('\n')[0] : e));
  }
  // Der absichtliche Queue-Fehler meldet sich als Fehler-Toast/Konsole – das ist gewollt.
  const echteJs = js.filter(m => !/Unbekannte Art|offline gespeicherter Eintrag/.test(m));
  ok(echteJs.length === 0, 'Keine JavaScript-Fehler: ' + JSON.stringify(echteJs.slice(0, 3)));
  await browser.close();
  console.log(fehler.length ? '\n' + fehler.length + ' FEHLER' : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
