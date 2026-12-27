// Website-Test: Angebots-Check als Haupt-CTA, Beispiel, Gewerke, Pilot, Platzhalter.
// node tools/e2e_website_cta.js
const { chromium } = require('playwright');
const BASIS = process.env.WEBSITE_BASE || 'http://localhost:8765/';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
  const fehler = [], js = [];
  const ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  page.on('pageerror', e => js.push(e.message));
  page.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  const warte = (ms = 250) => page.waitForTimeout(ms);
  const screenshot = async (name) => {
    if (!SCREENSHOT_DIR) return;
    require('fs').mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: require('path').join(SCREENSHOT_DIR, name + '-iphone-390x844.png') });
  };
  const text = async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  try {
    await page.goto(BASIS + 'index.html', { waitUntil: 'domcontentloaded' }); await warte();
    let t = await text();
    const hero = await page.evaluate(() => {
      const a = document.querySelector('.sc-hero .sc-btns a');
      const sticky = document.querySelector('.sc-sticky-cta a');
      const r = sticky && sticky.getBoundingClientRect();
      return { text: a && a.textContent.trim(), href: a && a.getAttribute('href'),
        stickyText: sticky && sticky.textContent.trim(), stickyH: r && r.height,
        canonical: document.querySelector('link[rel="canonical"]').href };
    });
    ok(hero.text === 'Kostenlosen Angebots-Check starten' && hero.href === 'angebots-check.html', 'Hero: Angebots-Check ist der Haupt-CTA');
    ok(hero.stickyText === 'Kostenlosen Angebots-Check starten' && hero.stickyH >= 44, 'Handy: Sticky-CTA vorhanden und mindestens 44 px hoch');
    // Feste Leiste darf erst nach dem ersten Hauptknopf erscheinen und keinen Text verdecken
    const leisteOben = await page.evaluate(() => { const r = document.querySelector('.sc-sticky-cta').getBoundingClientRect(); return r.top >= innerHeight || getComputedStyle(document.querySelector('.sc-sticky-cta')).visibility === 'hidden'; });
    ok(leisteOben, 'Handy: Sticky-Leiste oben noch versteckt (Hauptknopf sichtbar)');
    await page.evaluate(() => { const k = document.querySelector('.sc-hero .sc-btns .btn-signal'); scrollTo(0, k.getBoundingClientRect().bottom + scrollY + 40); });
    await warte(600);
    const leisteNach = await page.evaluate(() => { const el = document.querySelector('.sc-sticky-cta'); const r = el.getBoundingClientRect(); return getComputedStyle(el).visibility === 'visible' && r.top < innerHeight && r.bottom <= innerHeight; });
    ok(leisteNach, 'Handy: Sticky-Leiste erscheint nach dem Hauptknopf');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await warte(600);
    const fussFrei = await page.evaluate(() => { const f = document.querySelector('footer').getBoundingClientRect(); const l = document.querySelector('.sc-sticky-cta').getBoundingClientRect(); return f.bottom <= l.top + 1; });
    ok(fussFrei, 'Handy: Sticky-Leiste verdeckt am Seitenende keinen Footer-Text');
    await page.evaluate(() => scrollTo(0, 0)); await warte(400);
    ok(t.includes('23 offene Angebote') && t.includes('148.000 €') && t.includes('Beispiel mit erfundenen Zahlen'), 'Start: Zahlenbeispiel klar als Beispiel gekennzeichnet');
    ok(t.includes('SHK') && t.includes('Elektro') && t.includes('Maler') && t.includes('Wallbox'), 'Start: Gewerke-Beispiele SHK, Elektro und Maler');
    ok(t.includes('Nach vier Wochen') && t.includes('exportieren und mitnehmen'), 'Start: Pilot-Auswertung nach vier Wochen und Datenexport');
    ok(t.includes('Start 39 €, Pro 249 €') && t.includes('Weiterer Büro-Nutzer 39 €'), 'Start: Preise konsistent (Start/Pro, Zusatzpreise)');
    ok(t.includes('in Gründung') && t.includes('Wann Kundario nicht passt'), 'Start: ehrliche Grenzen bleiben');
    ok(!t.includes('[Telefon]') && !t.includes('[E-Mail]') && !t.includes('[Domain]'), 'Start: keine Kontakt-Platzhalter sichtbar');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Start: kein seitlicher Überlauf bei 390 px');
    await screenshot('index');

    await page.goto(BASIS + 'angebots-check.html', { waitUntil: 'domcontentloaded' }); await warte();
    await page.click('#ac-beispiel'); await warte(600);
    t = await text();
    ok(t.includes('Ergebnis besprechen') && t.includes('bleibt dabei in Ihrem Browser'), 'Check: „Ergebnis besprechen“ mit ehrlichem Hinweis lokal im Browser');
    ok(!t.includes('[Telefon]') && !t.includes('[E-Mail]'), 'Check: keine Kontakt-Platzhalter sichtbar');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Check: kein seitlicher Überlauf bei 390 px');
    await screenshot('angebots-check-ergebnis');
  } catch (e) {
    ok(false, 'Ablauf abgebrochen: ' + (e && e.message ? e.message.split('\n')[0] : e));
  }
  ok(js.length === 0, 'Keine JavaScript-Fehler: ' + JSON.stringify(js.slice(0, 3)));
  await browser.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
