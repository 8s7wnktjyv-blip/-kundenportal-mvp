// Konkurrenz-Paket: Rechnungsreife, Geldkalender, Preis-Feedback, Badge, SW-Hülle, Vergleich/Ehrlichkeit.
// node tools/e2e_konkurrenz.js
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
    // Website: Vergleich mit Kostenbeispielen + Ehrlichkeit
    await page.goto(BASIS + 'vergleich.html', { waitUntil: 'domcontentloaded' }); await warte();
    let t = await text();
    ok(t.includes('39 €') && t.includes('113') && t.includes('140') && t.includes('149') && t.includes('120'), 'Vergleich 1 Büro+2 Montage: Kundario 39 vs 113/140/149/120');
    ok(t.includes('249 €') && t.includes('427') && t.includes('399') && t.includes('386') && t.includes('390'), 'Vergleich 3 Büro+10 Montage: Kundario 249 vs 427/399/386/390');
    ok(t.includes('27.12.2026') && /netto/i.test(t), 'Vergleich: Stand 27.12.2026 und netto genannt');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Vergleich: kein seitlicher Überlauf bei 390 px');
    await shot('vergleich');
    await page.goto(BASIS + 'index.html', { waitUntil: 'domcontentloaded' }); await warte();
    t = await text();
    ok(!/vorgeprüft und mit Eingangsbestätigung/.test(t) && !/automatisch nachgefasst/.test(t), 'Start: keine überzogenen Versprechen (KI/Eingangsbestätigung/automatisch)');
    ok(/geplant|Integration erforderlich/.test(t), 'Start: Geplantes ehrlich gekennzeichnet');

    // SW-Hülle: alle index.html-Skripte enthalten
    const sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
    const idx = fs.readFileSync(__dirname + '/../app/index.html', 'utf8');
    const skripte = [...idx.matchAll(/src="(js\/[^"?]+)/g)].map(m => m[1]);
    ok(skripte.length > 20 && skripte.every(s => sw.includes(s)), 'SW-Hülle enthält alle ' + skripte.length + ' App-Skripte');
    ok(!sw.includes('addAll'), 'SW: kein addAll, einzelne Datei darf fehlen');

    // App im Testmodus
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
      const kunde = await K.neu('kunden', { name: 'Familie Huber' });
      const neuKunde = await K.neu('kunden', { name: 'Neuer Kunde' });
      const angebot = await K.neu('angebote', { kunde_id: kunde.id, nr: 'AN-1', status: 'angenommen', netto: 7000 });
      const auftrag = await K.neu('auftraege', { kunde_id: kunde.id, angebot_id: angebot.id, titel: 'Wohnzimmer streichen', status: 'abgeschlossen', wert_netto: 7000 });
      await K.neu('berichte', { auftrag_id: auftrag.id, nr: 'RB-1', status: 'unterschrieben', stunden: 20, material_euro: 300, fotos: ['x'], taetigkeit: 'Streichen', datum: '2026-12-20' });
      const alt = await K.neu('rechnungen', { kunde_id: kunde.id, nr: 'RE-1', status: 'bezahlt', netto: 1000, brutto: 1190, datum: '2026-11-01', faellig: '2026-11-15' });
      await K.neu('zahlungen', { rechnung_id: alt.id, betrag: 1190, datum: '2026-11-25' });
      await K.neu('rechnungen', { kunde_id: kunde.id, nr: 'RE-2', status: 'gestellt', netto: 2000, brutto: 2380, datum: '2026-12-20', faellig: '2027-01-03' });
      await K.neu('rechnungen', { kunde_id: neuKunde.id, nr: 'RE-3', status: 'gestellt', netto: 500, brutto: 595, datum: '2026-12-20', faellig: '2027-01-03' });
      await K.neu('angebote', { kunde_id: kunde.id, nr: 'AN-2', status: 'abgelehnt', netto: 1000, ablehngrund: 'Preis', wettbewerber_preis: 800 });
      await K.neu('anfragen', { kunde_id: kunde.id, betreff: 'Neue Anfrage Test', status: 'neu' });
      return { auftrag: auftrag.id };
    });

    await page.goto(BASIS + 'app/?testmodus#/uebersicht'); await page.reload(); await warte(1500);
    t = await text();
    ok(/Rechnung stellen|Rechnungsreife/.test(t) && t.includes('7.000'), 'Heute: Rechnungsreife-Punkt mit blockiertem Betrag');
    const badge = await page.evaluate(() => {
      const b = document.querySelector('.nav-badge, .badge, [class*=badge]');
      const link = document.querySelector('.nav a[data-v=uebersicht], .unterleiste a');
      return { badge: b ? b.textContent.trim() : null, label: link ? link.getAttribute('aria-label') : null };
    });
    ok(!!badge.badge && +badge.badge.replace('+', '') > 0, 'Badge: Zähler sichtbar (' + badge.badge + ')');
    await shot('app-uebersicht');

    await page.goto(BASIS + 'app/?testmodus#/auftraege/' + ids.auftrag); await warte(1000);
    t = await text();
    ok(t.includes('Rechnungsreife') && t.includes('bereit für die Rechnung'), 'Auftrag: Rechnungsreife-Karte bereit');
    ok(t.includes('fehlt wahrscheinlich') || t.includes('Fehlt wahrscheinlich'), 'Auftrag: ehrlicher Hinweis fehlt wahrscheinlich');
    await shot('app-auftrag');

    await page.goto(BASIS + 'app/?testmodus#/finanzen'); await warte(1000);
    t = await text();
    ok(t.includes('Geldkalender') && /Median/.test(t), 'Finanzen: Geldkalender mit Median-Rechenweg');
    ok(/13\.01\.2027|13\.1\.2027/.test(t), 'Geldkalender: erwartetes Datum Fälligkeit + 10 Tage');
    ok(/neu – noch keine Zahlungshistorie|noch nicht schätzbar/.test(t), 'Geldkalender: neuer Kunde ehrlich ohne Datum');
    await shot('app-finanzen');

    await page.goto(BASIS + 'app/?testmodus#/auswertungen'); await warte(1000);
    t = await text();
    ok(/Preis-Feedback|Wettbewerberpreis/.test(t) && t.includes('25'), 'Auswertungen: Preis-Feedback mit Abstand %');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'App: kein seitlicher Überlauf bei 390 px');
    await shot('app-auswertungen');
  } catch (e) {
    ok(false, 'Ablauf abgebrochen: ' + (e && e.message ? e.message.split('\n')[0] : e));
  }
  ok(js.length === 0, 'Keine JavaScript-Fehler: ' + JSON.stringify(js.slice(0, 3)));
  await browser.close();
  console.log(fehler.length ? '\n' + fehler.length + ' FEHLER' : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
