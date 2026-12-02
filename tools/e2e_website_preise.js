// Website-Test: Preise und Anbieterempfehlung, einschließlich iPhone-Screenshots.
// node tools/e2e_website_preise.js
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
    await page.goto(BASIS + 'preise.html', { waitUntil: 'domcontentloaded' }); await warte();
    let t = await text();
    ok(t.includes('249 € pro Monat') && t.includes('alle Funktionen'), 'Preise: 249 € mit allen Funktionen');
    ok(t.includes('2 Büro-Nutzer') && t.includes('49 € / Monat') && t.includes('59 € / Monat') && t.includes('19 € / Monat'), 'Preise: Büro, Außendienst und Montage korrekt');
    ok(t.includes('Selbsteinrichtung mit Assistent') && t.includes('750 € einmalig'), 'Preise: kostenlose Selbsteinrichtung und Partner-Einrichtung');
    ok(!t.includes('Kundario Software') && !t.includes('119 €') && !t.includes('129 € / Monat'), 'Preise: alter Tarif und kostenpflichtige Funktionsmodule entfernt');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Preise: kein seitlicher Überlauf bei 390 px');
    await screenshot('preise');
    await page.click('[data-pr="buero"][data-d="1"]'); await warte();
    ok((await page.locator('#pr-monat').innerText()).replace(/[^\d]/g, '') === '298', 'Preisrechner: dritter Büro-Nutzer kostet 49 €');
    await page.click('[data-pr="fristen"][data-d="1"]'); await warte();
    ok((await page.locator('#pr-monat').innerText()).replace(/[^\d]/g, '') === '348' && (await page.locator('#pr-fristen').innerText()) === '10', 'Preisrechner: Fristen-Service startet bei 10 Objekten für 50 €');
    await page.check('input[name="pr-einrichtung"][value="partner"]'); await warte();
    ok(/750\s*€\s*einmalig/.test(await page.locator('#pr-einmal').innerText()), 'Preisrechner: Partnereinrichtung kostet einmalig 750 €');

    await page.goto(BASIS + 'vergleich.html', { waitUntil: 'domcontentloaded' }); await warte();
    t = await text();
    ok(t.includes('alle Funktionen und 2 Büro-Nutzer') && t.includes('750 € über Vertriebspartner'), 'Vergleich: Kundario-Preise und Einrichtung aktuell');
    ok(!t.includes('Warum ist Kundario teurer') && !t.includes('Kundario Software'), 'Vergleich: alte Tarif- und Betreuungserzählung entfernt');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Vergleich: kein seitlicher Überlauf bei 390 px');
    await screenshot('vergleich');
    await page.check('input[name="schwer"][value="baustelle"]'); await warte();
    await page.check('input[name="budget"][value="ab150"]'); await warte();
    ok((await page.locator('#vk-ergebnis b').first().innerText()) === 'Kundario', 'Empfehlung: integriertes Handwerk und Büro ab 150 € → Kundario');
    await page.check('input[name="budget"][value="unter150"]'); await warte();
    ok((await page.locator('#vk-ergebnis b').first().innerText()) !== 'Kundario', 'Empfehlung: Budget unter 150 € → keine Kundario-Empfehlung');
    await page.check('input[name="schwer"][value="rechnungen"]'); await page.check('input[name="budget"][value="offen"]'); await warte();
    const nurRechnungen = await page.evaluate(() => (document.getElementById('vk-ergebnis') || {}).innerHTML || '');
    ok(/Rechnungsprogramm/.test(nurRechnungen) && /Lexware Office/.test(nurRechnungen) && !/<b>Kundario<\/b>/.test(nurRechnungen), 'Empfehlung: „Nur Rechnungen und Buchhaltung“ → zuerst ein Rechnungsprogramm, nicht Kundario');
    await page.check('input[name="schwer"][value="baustelle"]'); await page.check('input[name="budget"][value="ab150"]'); await warte();
    const mitKundario = await page.evaluate(() => (document.getElementById('vk-ergebnis') || {}).innerHTML || '');
    ok(/249\s*€/.test(mitKundario) && !/119\s*€/.test(mitKundario), 'Empfehlung: Kundario nennt 249 € aus AGENTS.md und nicht 119 €');
  } catch (e) {
    ok(false, 'Ablauf abgebrochen: ' + (e && e.message ? e.message.split('\n')[0] : e));
  }
  ok(js.length === 0, 'Keine JavaScript-Fehler: ' + JSON.stringify(js.slice(0, 3)));

  await browser.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
