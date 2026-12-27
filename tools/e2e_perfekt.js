// Perfekt-Runde: Audit-Fixes App + Technik + Website/Demo.
// node tools/e2e_perfekt.js
const { chromium } = require('playwright');
const fs = require('fs');
const BASIS = process.env.BASIS || 'http://localhost:8765/';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const fehler = [], js = [];
  const ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  page.on('pageerror', e => js.push(e.message));
  page.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  const warte = (ms = 450) => page.waitForTimeout(ms);
  const text = async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  const shot = async (name) => { if (!SCREENSHOT_DIR) return; fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); await page.screenshot({ path: SCREENSHOT_DIR + '/' + name + '.png' }); };
  try {
    // ---- Website mobil: Nav auf was-passiert-wenn + umzug ----
    for (const seite of ['was-passiert-wenn.html', 'umzug.html']) {
      await page.goto(BASIS + seite, { waitUntil: 'domcontentloaded' }); await warte();
      ok(await page.locator('.nav-toggle').count() === 1, seite + ': Menü-Knopf vorhanden');
      await page.click('.nav-toggle'); await warte(300);
      ok(await page.evaluate(() => document.getElementById('main-nav').classList.contains('open')), seite + ': mobile Nav öffnet');
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), seite + ': kein Überlauf bei 390 px');
      await shot(seite.replace('.html', '') + '-iphone-390x844');
    }
    let t = await text();
    ok(/typischerweise an einem Tag/.test(t), 'Umzug: Dauer als typischer Ablauf, kein Versprechen');

    // ---- Start: Pilot-Chip, CTA-Umlenkung, Tabbar ----
    await page.goto(BASIS + 'index.html', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.locator('.pilot-chip').count() >= 1, 'Start: Pilot-Chip im Hero');
    ok(await page.evaluate(() => [...document.querySelectorAll('a')].some(a => a.dataset.ctaUmlenkung === '1' && a.getAttribute('href') === 'angebots-check.html')), 'CTA: Termin-Knopf führt ehrlich zum Angebots-Check (Kontakt-Platzhalter)');
    await page.goto(BASIS + 'preise.html', { waitUntil: 'domcontentloaded' }); await warte();
    const tab = await page.evaluate(() => [...document.querySelectorAll('.site-tabbar a')].map(a => a.textContent.trim() + '|' + a.getAttribute('href')).join(','));
    ok(/Kontakt\|kontakt\.html/.test(tab) && !/Anrufen/.test(tab), 'Tabbar: Kontakt statt Anrufen ohne Telefonnummer (' + tab + ')');
    ok(/Check\|angebots-check\.html/.test(tab), 'Tabbar: Check statt Termin ohne Buchung');
    ok(await page.evaluate(() => { const a = document.querySelector('.site-tabbar a'); return a && a.getBoundingClientRect().height >= 44; }), 'Tabbar: Tippfläche mindestens 44 px');
    await shot('start-iphone-390x844');

    // ---- Desktop-Header 1280 ----
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(BASIS + 'index.html', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Desktop 1280: kein seitlicher Überlauf');
    ok(await page.evaluate(() => { const h = document.querySelector('.header-inner'); return h && h.scrollWidth <= h.clientWidth + 1; }), 'Desktop 1280: Kopfzeile passt in eine Zeile');
    await shot('start-desktop-1280');
    await page.setViewportSize({ width: 390, height: 844 });

    // ---- Demo + AV Ehrlichkeit ----
    await page.goto(BASIS + 'demo.html', { waitUntil: 'domcontentloaded' }); await warte(700);
    t = await text();
    ok(/Entscheidungsliste/.test(t) && /Geldkalender/.test(t) && /Rechnungsreife/.test(t) && /Preis-Feedback/.test(t), 'Demo: Konkurrenz-Vorteile verlinkt');
    ok(/KI: simuliert \/ geplant/.test(t), 'Demo: KI als simuliert/geplant gekennzeichnet');
    await shot('demo-iphone-390x844');
    await page.goto(BASIS + 'av-vertrag.html', { waitUntil: 'domcontentloaded' }); await warte();
    t = await text();
    ok(!/zertifiziert nach ISO 27001/.test(t) && /Entwurf/.test(t), 'AV-Vertrag: Entwurf, keine ISO-Behauptung ohne Anbieter');
    ok(await page.evaluate(() => !!document.querySelector('meta[property="og:image"]')), 'og:image vorhanden');

    // ---- App: HV-Startassistent ----
    await page.goto(BASIS + 'app/?testmodus#registrieren');
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(BASIS + 'app/?testmodus#registrieren'); await warte(600);
    await page.fill('input[name=name]', 'Hanna Verwaltung'); await page.fill('input[name=email]', 'hv@test.de');
    await page.fill('input[name=pw]', 'geheim123'); await page.check('input[name=agb]');
    await page.click('form[data-auth] button[type=submit]'); await warte(600);
    await page.fill('input[name=name]', 'Verwaltung Test');
    await page.selectOption('select[name=gewerk]', 'Hausverwaltung');
    await page.click('form[data-auth] button[type=submit]'); await warte(1000);
    await page.goto(BASIS + 'app/?testmodus#/startassistent'); await warte(800);
    t = await text();
    ok(/Startassistent/.test(t) && /Hausverwaltung/.test(t), 'HV: Startassistent erreichbar');
    ok(/Menü wechselt/.test(t), 'HV: Folgen der Betriebsart offen erklärt');
    await page.click('form[data-f=startassistent] button[type=submit]'); await warte(700);
    await page.click('form[data-f=startassistent] button[type=submit]'); await warte(700);
    t = await text();
    ok(/Erstes Objekt/.test(t), 'HV: Schritt 3 ist erstes Objekt statt Angebot');
    await page.fill('input[name=objekt_name]', 'Ringstraße 10');
    await page.fill('input[name=einheiten]', '8');
    await page.click('form[data-f=startassistent] button[type=submit]'); await warte(1000);
    t = await text();
    ok(/Ringstraße 10/.test(t), 'HV: Objekt angelegt und geöffnet');
    ok(await page.evaluate(() => !!(K.ctx.betrieb.kalkulation.startassistent || {}).fertig), 'HV: fertig erst nach Erfolg gesetzt');
    await shot('app-hv-objekt-iphone-390x844');

    // safeUrl + Druck + Dialog-Dirty (im App-Kontext)
    ok(await page.evaluate(() => U.safeUrl('javascript:alert(1)') === '' && U.safeUrl('https://example.de') === 'https://example.de' && U.safeUrl('#/kunden') === '#/kunden'), 'safeUrl: javascript: blockiert, https/# erlaubt');
    ok(await page.evaluate(() => {
      window.print = () => {};
      U.drucken('<div class="doc">Test</div>', 'Testdruck');
      const da = document.getElementById('druck').innerHTML.includes('Test') && document.body.classList.contains('druck-dokument');
      window.dispatchEvent(new Event('afterprint'));
      return da && document.getElementById('druck').innerHTML === '' && !document.body.classList.contains('druck-dokument');
    }), 'Druck: Dokument gesetzt, afterprint räumt Altstand weg');

    const dlg = page.evaluate(() => { window.__dlg = U.dialog('Test', '<input name="x" value="">'); });
    await warte(300);
    await page.fill('dialog[open] input[name=x]', 'Eingabe');
    await page.click('dialog[open] footer button[value=""]'); await warte(300);
    ok(await page.locator('dialog[open] .dlg-warn').count() === 1, 'Dialog: Dirty-Check fragt vor Verwerfen');
    await page.click('[data-dlg-weiter]'); await warte(200);
    ok(await page.evaluate(() => document.querySelector('dialog[open] input[name=x]').value === 'Eingabe'), 'Dialog: Weiter bearbeiten behält Eingabe');
    await page.keyboard.press('Escape'); await warte(300);
    ok(await page.locator('dialog[open] .dlg-warn').count() === 1, 'Dialog: Esc fragt bei Änderungen nach');
    await page.click('[data-dlg-weg]'); await warte(300);
    ok(await page.locator('dialog[open]').count() === 0, 'Dialog: Verwerfen schließt');

    // Export-Fehler ehrlich (eine Tabelle schlägt fehl)
    const exp = await page.evaluate(async () => {
      const alt = K.liste;
      K.liste = (tab, o) => tab === 'kunden' ? Promise.reject(new Error('Testfehler')) : alt(tab, o);
      try { const d = await K.exportBauen(false); return d.map(x => x.name); }
      finally { K.liste = alt; }
    });
    ok(exp.includes('FEHLER.txt') && exp.includes('daten/kunden.FEHLER.txt') && !exp.includes('daten/kunden.json'), 'Export: fehlende Tabelle ehrlich benannt statt leer');

    // Logout löscht Session-Filter
    await page.evaluate(() => sessionStorage.setItem('kunden-suche', 'geheim'));
    await page.evaluate(() => document.querySelector('[data-abmelden]').click()); await warte(700);
    ok(await page.evaluate(() => sessionStorage.getItem('kunden-suche') === null), 'Logout: Session-Filter gelöscht');

    // ---- Handwerk: Plantafel Sonntag/mehrtägig/Esc, Kalender, Filter-Chip ----
    await page.goto(BASIS + 'app/?testmodus#registrieren'); await warte(500);
    await page.fill('input[name=name]', 'Chef Test'); await page.fill('input[name=email]', 'chef2@test.de');
    await page.fill('input[name=pw]', 'geheim123'); await page.check('input[name=agb]');
    await page.click('form[data-auth] button[type=submit]'); await warte(600);
    await page.fill('input[name=name]', 'Elektro Test');
    await page.selectOption('select[name=gewerk]', 'Elektro');
    await page.click('form[data-auth] button[type=submit]'); await warte(1000);
    await page.evaluate(async () => {
      const mon = new Date(); mon.setHours(8, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
      const so = new Date(mon.getTime() + 6 * 864e5);
      await K.neu('termine', { titel: 'Sonntagstermin', art: 'ausfuehrung', beginn: so.toISOString(), ende: new Date(so.getTime() + 2 * 36e5).toISOString(), mitarbeiter: [K.ctx.user.id], ort: 'Baustelle Nord', kunde_sichtbar: true });
      await K.neu('termine', { titel: 'Mehrtägige Baustelle', art: 'ausfuehrung', beginn: mon.toISOString(), ende: new Date(mon.getTime() + 3 * 864e5).toISOString(), mitarbeiter: [K.ctx.user.id], ort: 'Baustelle Süd', kunde_sichtbar: true });
      await K.neu('kunden', { name: 'Filterkunde' });
    });
    await page.goto(BASIS + 'app/?testmodus#/plantafel'); await warte(900);
    t = await text();
    ok(/Sonntagstermin/.test(t), 'Plantafel: Sonntag wird gezeigt');
    ok(/mehrtägig/.test(t), 'Plantafel: mehrtägiger Termin gekennzeichnet');
    ok(await page.evaluate(() => document.querySelectorAll('.plantafel thead th').length === 8), 'Plantafel: 7 Tage + Mitarbeiter');
    await page.click('[data-a=ptModus]'); await warte(700);
    await page.keyboard.press('Escape'); await warte(700);
    ok(await page.evaluate(() => sessionStorage.getItem('pt-modus') === '0'), 'Plantafel: Esc beendet Verschieben-Modus');
    await shot('app-plantafel-iphone-390x844');

    await page.goto(BASIS + 'app/?testmodus#/kalender'); await warte(900);
    t = await text();
    ok(/Mehrtägige Baustelle/.test(t) && /mehrtägig/.test(t) && /Baustelle Süd/.test(t), 'Kalender: mehrtägig mit Ort/Art-Chips');
    ok(await page.locator('#kal-datum').count() === 1, 'Kalender: Datumssprung vorhanden');
    ok(await page.evaluate(() => { const b = document.querySelector('.kal-plus'); return b && b.getBoundingClientRect().height >= 44; }), 'Kalender: +-Knopf mindestens 44 px');
    ok(await page.evaluate(() => !!document.querySelector('.nav a[aria-current="page"], .unten a[aria-current="page"]')), 'Navigation: aria-current gesetzt');
    await shot('app-kalender-iphone-390x844');

    await page.goto(BASIS + 'app/?testmodus#/kunden'); await warte(800);
    await page.fill('[data-suche="kunden-suche"]', 'Filter'); await warte(900);
    t = await text();
    ok(/Filter:/.test(t) && /Zurücksetzen/.test(t), 'Kunden: Filter-Chip mit Zurücksetzen');
    ok(await page.evaluate(() => document.activeElement && document.activeElement.dataset.suche === 'kunden-suche'), 'Suche: Fokus bleibt nach Neuzeichnen im Feld');
    await page.click('[data-filter-reset="kunden-suche"]'); await warte(800);
    ok(await page.evaluate(() => !sessionStorage.getItem('kunden-suche')), 'Filter: Zurücksetzen löscht Suche');

    // Cache-Version einheitlich
    const idx = fs.readFileSync(__dirname + '/../app/index.html', 'utf8');
    const versionen = [...new Set([...idx.matchAll(/\?v=([0-9-]+)/g)].map(m => m[1]))];
    ok(versionen.length === 1, 'Cache-Version einheitlich gestempelt: ' + versionen.join(','));
    const sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
    ok(sw.includes('no-cache') && sw.includes('4000'), 'SW: no-cache-Hülle mit Timeout-Race');

    ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  } catch (e) {
    console.log('FEHLER Ausnahme: ' + e.message); fehler.push(e.message);
  }
  await browser.close();
  console.log(fehler.length ? '\n' + fehler.length + ' FEHLER' : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
