// Perfekt-Runde 2 (Website): Laufzeit neutral, echte Preise, Handy-Fixes.
// node tools/e2e_perfekt2_website.js  (SCREENSHOT_DIR=... für Screenshots 390x844)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASIS = process.env.BASIS || 'http://localhost:8765/';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
const WURZEL = path.join(__dirname, '..');
let fehler = 0;
const ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler++; };
const lies = (f) => fs.readFileSync(path.join(WURZEL, f), 'utf8');
const htmlDateien = fs.readdirSync(WURZEL).filter(f => f.endsWith('.html') && !f.startsWith('demo'));

// ---- Statisch: keine Laufzeit-Widersprüche (Wettbewerber-Angaben in vergleich.html ausgenommen) ----
for (const f of htmlDateien) {
  const s = lies(f);
  if (f !== 'vergleich.html') {
    ok(!/monatlich kündbar|Mindestlaufzeit|12 Monate Laufzeit|18 Monate/.test(s), f + ': keine widersprüchliche Laufzeit-Aussage');
  }
  ok(!/decoding="async" decoding=/.test(s), f + ': kein doppeltes decoding-Attribut');
  ok(!/Ab 249 €/.test(s), f + ': kein „Ab 249“ (Start 39 / Pro 249)');
  for (const m of s.matchAll(/(?:css\/style\.css|js\/main\.js)\?v=([^"']+)/g)) {
    ok(m[1] === '20261228-36', f + ': Cache-Version 20261228-36 (' + m[0] + ')');
  }
}
const vgl = lies('vergleich.html');
ok(/<th>Laufzeit<\/th><td class="vg-wir">im Angebot festgelegt<\/td>/.test(vgl), 'Vergleich: Laufzeit im Angebot festgelegt');
ok(!/Bei uns sind es 12 Monate|12 Monate Laufzeit\.<\/strong> Monatlich kündbar ist bei uns nicht/.test(vgl), 'Vergleich: keine 12-Monate-Behauptung für Kundario');
ok(/<dd><b>249 €\.<\/b> Alle verfügbaren Funktionen enthält Pro/.test(vgl) && !/<dd><b>63 €\.<\/b>/.test(vgl), 'Vergleich FAQ 1: alle Funktionen = Pro 249 €, nicht 63 €');
ok(/Start kostet 39 €[\s\S]{0,200}zusammen 63 €/.test(vgl), 'Vergleich FAQ 1: Start-Alternative mit Rechenweg erklärt');
for (const f of ['index.html', 'preise.html', 'rechner.html', 'was-passiert-wenn.html', 'betriebe.html', 'makler.html']) {
  ok(/Laufzeit und Kündigung stehen im Pilot-Angebot/.test(lies(f)), f + ': neutrale Laufzeit-Formulierung');
}
ok(/Laufzeit und Kündigung stehen im Pilot-Angebot/.test(lies('js/preisrechner.js')), 'preisrechner.js: neutrale Laufzeit-Formulierung');
ok(!/monatlich kündbar/.test(lies('js/preisrechner.js')), 'preisrechner.js: kein „monatlich kündbar“');
const ac = lies('js/angebots-check.js');
ok(!/\b721\b/.test(ac) && /Start kostet 39 €/.test(ac) && /Pro mit allen verfügbaren Funktionen 249 €/.test(ac), 'angebots-check.js: keine 721 €, echte Preise Start 39 / Pro 249');
ok(/Annahmen unten/.test(ac) && !/Annahmen oben/.test(ac), 'angebots-check.js: „Annahmen unten“');
for (const f of ['makler.html', 'leistungen.html', 'hausverwaltungen.html']) {
  ok(!/378 €|477 €|129 €|99 € im Monat/.test(lies(f)), f + ': keine alten Modulpreise (378/477/129/99)');
}
ok(/Marketing Plus <em>geplant<\/em>/.test(lies('leistungen.html')) && /Textvorschläge der KI sind dafür geplant/.test(lies('leistungen.html')), 'Leistungen: KI bei Marketing Plus ehrlich geplant');
for (const f of htmlDateien.filter(f => /^(branche|gewerk)-/.test(f))) {
  ok(!/automatische[rn]? Erinnerung|automatisch nachgefasst|Automatisches Nachfassen|Angebote automatisch/.test(lies(f)), f + ': Erinnerung vorbereitet/Freigabe statt automatisch');
}
ok(/loading="eager" fetchpriority="high"/.test(lies('index.html')), 'Index: Hero-Bild eager + fetchpriority high');
const sm = lies('sitemap.xml');
ok(sm.includes('sonderangebote.html') && sm.includes('nutzungsbedingungen.html') && !sm.includes('/kunde.html'), 'Sitemap: sonderangebote + nutzungsbedingungen drin, kunde (robots disallow) raus');
ok(/rootMargin: "0px 0px 12% 0px"/.test(lies('js/main.js')), 'main.js: Reveal rootMargin positiv');
const css = lies('css/style.css');
ok(/h1, h2[^{]*\{[^}]*hyphens: none/.test(css), 'CSS: hyphens none für h1/h2');
ok(/\.reveal \{[^}]*transition: opacity \.35s/.test(css), 'CSS: Reveal 0.35s');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const js = [];
  page.on('pageerror', e => js.push(e.message));
  const warte = (ms = 500) => page.waitForTimeout(ms);
  const shot = async (name) => { if (!SCREENSHOT_DIR) return; fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); await page.screenshot({ path: SCREENSHOT_DIR + '/' + name + '.png' }); };
  try {
    for (const seite of ['index.html', 'preise.html', 'vergleich.html', 'angebots-check.html']) {
      await page.goto(BASIS + seite, { waitUntil: 'domcontentloaded' }); await warte();
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), seite + ': kein seitlicher Überlauf bei 390 px');
      ok(await page.evaluate(() => [...document.querySelectorAll('h1,h2')].slice(0, 6).every(h => getComputedStyle(h).hyphens === 'none')), seite + ': h1/h2 hyphens none (gerechnet)');
      const hoehen = await page.evaluate(() => ['.theme-toggle', '.nav-toggle', '.logo'].map(s => { const el = document.querySelector(s); return el ? Math.round(el.getBoundingClientRect().height) : 0; }));
      ok(hoehen.every(h => h >= 44), seite + ': Theme/Menü/Logo mindestens 44 px (' + hoehen.join('/') + ')');
      await shot(seite.replace('.html', '') + '-390x844');
    }
    // sc-link + Chips-Fade (Index / Leistungen)
    await page.goto(BASIS + 'index.html', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.evaluate(() => { const a = document.querySelector('.sc-link'); return a && a.getBoundingClientRect().height >= 44; }), 'Index: sc-link mindestens 44 px');
    ok(await page.evaluate(() => { const el = document.querySelector('.sc-sprung'); const m = getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage; return /linear-gradient/.test(m); }), 'Index: Chips Fade-Maske rechts');
    // Mehr-dazu (Branchen)
    await page.goto(BASIS + 'branchen.html', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.evaluate(() => { const d = document.querySelector('.gw-d'); d.open = true; const a = d.querySelector('.gw-mehr'); return a && a.getBoundingClientRect().height >= 44; }), 'Branchen: „Mehr dazu“ mindestens 44 px');
    await page.goto(BASIS + 'leistungen.html', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.evaluate(() => { const el = document.querySelector('.sprung'); const m = getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage; return /linear-gradient/.test(m) && el.querySelector('a').getBoundingClientRect().height >= 44; }), 'Leistungen: Sprung-Chips Fade + 44 px');
    // Vergleich: erste Spalte sticky
    await page.goto(BASIS + 'vergleich.html#tabelle', { waitUntil: 'domcontentloaded' }); await warte();
    ok(await page.evaluate(() => { const th = document.querySelector('.vk-gross tbody th'); return getComputedStyle(th).position === 'sticky'; }), 'Vergleich: erste Tabellenspalte sticky');
    // Preisrechner: Ergebniszeile + neutrale Laufzeit
    await page.goto(BASIS + 'preise.html#preisrechner', { waitUntil: 'domcontentloaded' }); await warte();
    await page.check('input[name="pr-paket"][value="pro"]'); await warte(200);
    const pr = await page.evaluate(() => ({
      einmal: document.getElementById('pr-einmal').textContent,
      zeile: document.querySelector('#pr-liste li').getBoundingClientRect().width,
      box: document.querySelector('.pr-ergebnis').getBoundingClientRect().width,
      preis: document.getElementById('pr-monat').textContent
    }));
    ok(/Laufzeit und Kündigung stehen im Pilot-Angebot/.test(pr.einmal) && !/monatlich kündbar|12 Monate/.test(pr.einmal), 'Preisrechner: Ergebnis neutrale Laufzeit (' + pr.einmal + ')');
    ok(pr.zeile <= pr.box && /249/.test(pr.preis), 'Preisrechner: Ergebniszeile passt in die Box, Pro 249 €');
    // Angebots-Check: Fazit + Fehler sichtbar
    await page.goto(BASIS + 'angebots-check.html', { waitUntil: 'domcontentloaded' }); await warte();
    await page.click('#ac-einfuegen-los'); await warte(700);
    ok(await page.evaluate(() => { const f = document.getElementById('ac-fehler'); const r = f.getBoundingClientRect(); return !f.hidden && r.top >= 0 && r.bottom <= innerHeight; }), 'Angebots-Check: Fehler oben sichtbar (in den Blick gescrollt)');
    await page.click('#ac-beispiel'); await warte(900);
    const fazit = await page.evaluate(() => document.getElementById('ac-fazit').textContent);
    ok(/Annahmen unten/.test(fazit) && /Start kostet 39 €/.test(fazit) && /249 €/.test(fazit) && !/721/.test(fazit), 'Angebots-Check: Fazit mit Annahmen unten + Start 39 / Pro 249');
    // Kontakt: Platzhalter ohne Link-Optik / Selbst-Link
    await page.goto(BASIS + 'kontakt.html', { waitUntil: 'domcontentloaded' }); await warte();
    const kontakt = await page.evaluate(() => [...document.querySelectorAll('.platzhalter-kontakt')].map(a => ({ href: a.getAttribute('href'), text: a.textContent.trim() })));
    ok(kontakt.length >= 2 && kontakt.every(k => !k.href && k.text === 'wird noch bekannt gegeben'), 'Kontakt: Platzhalter ohne href, „wird noch bekannt gegeben“ (' + JSON.stringify(kontakt) + ')');
    ok(js.length === 0, 'Keine JS-Fehler (' + js.join('; ') + ')');
  } finally {
    await browser.close();
  }
  console.log(fehler === 0 ? 'PERFEKT2 WEBSITE: ALLE OK' : 'PERFEKT2 WEBSITE: ' + fehler + ' FEHLER');
  process.exit(fehler ? 1 : 0);
})();
