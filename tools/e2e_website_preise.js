// Website-Test: Preise (Start/Pro), Vergleich, „Was passiert, wenn …“ – einschließlich iPhone-Screenshots.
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
  const monat = async () => (await page.locator('#pr-monat').innerText()).replace(/[^\d]/g, '');

  try {
    await page.goto(BASIS + 'preise.html', { waitUntil: 'domcontentloaded' }); await warte();
    let t = await text();
    ok(t.includes('Start 39 €') && t.includes('Pro 249 €'), 'Preise: Start 39 € und Pro 249 €');
    ok(t.includes('39 € / Monat') && t.includes('12 € / Monat'), 'Preise: weiterer Büro-Nutzer 39 €, weitere Montagekraft 12 €');
    ok(t.includes('2 Monate gratis'), 'Preise: bei Jahreszahlung zwei Monate gratis');
    ok(t.includes('Selbsteinrichtung mit Assistent') && t.includes('750 € einmalig'), 'Preise: kostenlose Selbsteinrichtung und Partner-Einrichtung');
    // Ganze Zahlen prüfen: „49 € / Monat“ steckt sonst auch in „249 € / Monat“
    ok(!/(^|[^\d,])(59|49|19) € \/ Monat/.test(t), 'Preise: alter Tarif (Außendienst 59 €, 49 €, 19 €) entfernt');
    ok(!t.includes('Kundario Software') && !t.includes('119 €') && !t.includes('129 € / Monat'), 'Preise: alte Funktionsmodule entfernt');
    ok(t.includes('in der App gebaut, Einsatz im Pilot ab Januar 2027') && !t.includes('zurzeit noch kein Bereich'), 'V3: Preisseite und Leistungsseite sagen denselben Status');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Preise: kein seitlicher Überlauf bei 390 px');
    await screenshot('preise');

    ok(await monat() === '39', 'Preisrechner: Start mit 1 Büro-Nutzer und 2 Montagekräften = 39 €');
    await page.click('[data-pr="monteur"][data-d="1"]'); await warte();
    ok(await monat() === '51', 'Preisrechner: 1 Büro-Nutzer und 3 Montagekräfte = 51 €');
    await page.click('[data-pr="monteur"][data-d="-1"]'); await warte();
    await page.check('input[name="pr-paket"][value="pro"]'); await warte();
    ok(await monat() === '249', 'Preisrechner: Pro mit 3 Büro-Nutzern und 10 Montagekräften = 249 €');
    for (let i = 0; i < 4; i++) { await page.click('[data-pr="buero"][data-d="1"]'); await warte(80); }
    ok(await monat() === '405', 'Preisrechner: 7 Büro-Nutzer und 10 Montagekräfte = 405 € (' + await monat() + ')');
    await page.check('input[name="pr-einrichtung"][value="partner"]'); await warte();
    ok(/750\s*€\s*einmalig/.test(await page.locator('#pr-einmal').innerText()), 'Preisrechner: Partnereinrichtung kostet einmalig 750 €');
    await screenshot('preisrechner');

    await page.goto(BASIS + 'vergleich.html', { waitUntil: 'domcontentloaded' }); await warte();
    t = await text();
    ok(t.includes('Start 39 €') && t.includes('Pro 249 €') && t.includes('750 €'), 'Vergleich: Kundario-Preise und Einrichtung aktuell');
    ok(!t.includes('Warum ist Kundario teurer') && !t.includes('Kundario Software'), 'Vergleich: alte Tarif- und Betreuungserzählung entfernt');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Vergleich: kein seitlicher Überlauf bei 390 px');
    await screenshot('vergleich');
    await page.check('input[name="schwer"][value="baustelle"]'); await warte();
    await page.check('input[name="budget"][value="ab150"]'); await warte();
    ok((await page.locator('#vk-ergebnis b').first().innerText()) === 'Kundario', 'Empfehlung: integriertes Handwerk und Büro ab 150 € → Kundario');
    await page.check('input[name="budget"][value="unter150"]'); await warte();
    ok((await page.locator('#vk-ergebnis b').first().innerText()) !== 'Kundario', 'Empfehlung: Budget unter 150 € → keine Kundario-Empfehlung');

    // V2: „Was passiert, wenn …“ erreichbar und im Menü verlinkt
    await page.goto(BASIS + 'index.html', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.evaluate(() => !!document.querySelector('.main-nav a[href="was-passiert-wenn.html"]')), 'V2: „Was passiert, wenn …“ steht im Menü');
    await page.goto(BASIS + 'was-passiert-wenn.html', { waitUntil: 'domcontentloaded' }); await warte();
    t = await text();
    ok(t.includes('Was passiert, wenn') && t.includes('Server in der EU') && t.includes('keine automatischen Sicherungen'), 'V2: Seite nennt Ausfall, Datenexport, Kündigung, Serverstandort EU und Sicherungen');
    ok(t.includes('Export') && t.includes('Laufzeit und Kündigung stehen im Pilot-Angebot') && !t.includes('monatlich kündbar') && t.includes('Daten gehören Ihnen'), 'V2: Export und Kündigung in einfacher Sprache (Laufzeit neutral im Angebot)');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'V2: kein seitlicher Überlauf bei 390 px');
    await screenshot('was-passiert-wenn');
  } catch (e) {
    ok(false, 'Ablauf abgebrochen: ' + (e && e.message ? e.message.split('\n')[0] : e));
  }
  ok(js.length === 0, 'Keine JavaScript-Fehler: ' + JSON.stringify(js.slice(0, 3)));

  await browser.close();
  console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
