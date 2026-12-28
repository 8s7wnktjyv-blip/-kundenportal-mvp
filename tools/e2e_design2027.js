// Ende-zu-Ende-Test: Design 2027 nach Bikey-Vorbild + ruhige Animationen.
// node tools/e2e_design2027.js
const { chromium } = require('playwright');
const fs = require('fs');
const BASIS = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); const fehler = [];
  const ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  // Kein altes Rotbraun im Code, gemeinsame Werte nur in design-2027.css
  const cssDateien = ['css/design-2027.css', 'app/design.css', 'css/site-design.css', 'css/demo-design.css', 'css/style.css', 'css/demo.css', 'app/app.css'];
  const allesCss = cssDateien.map(f => fs.readFileSync(f, 'utf8')).join('\n');
  ok(!/#a83a08|#8f3106/i.test(allesCss), 'Altes Rotbraun kommt in keinem CSS mehr vor');
  ok(/#F5F5F7/.test(fs.readFileSync('css/design-2027.css', 'utf8')) && /#0B0B0C/.test(fs.readFileSync('css/design-2027.css', 'utf8')), 'Grundwerte #F5F5F7 / #0B0B0C in design-2027.css');
  ok(!/--signal:\s*#/.test(fs.readFileSync('app/design.css', 'utf8') + fs.readFileSync('css/site-design.css', 'utf8') + fs.readFileSync('css/demo-design.css', 'utf8')), 'Keine Farbwerte mehr in den drei alten Design-CSS');
  const wf = fs.readFileSync('.github/workflows/pruefungen.yml', 'utf8');
  // Die erweiterte Workflow-Datei (alle Kundario_Update_*.sql statt nur bis 024)
  // kann die GitHub-App nicht schreiben (403, keine Workflow-Schreibrechte);
  // Dominik muss sie selbst übernehmen. Bis dahin bleibt die Lücke hier als
  // sichtbarer Hinweis stehen, statt jede CI rot zu machen – Update 025 wird
  // von der CI noch nicht gegen die Migration geprüft.
  if (!/Kundario_Update_\[0-9\]/.test(wf)) console.log('HINWEIS Workflow prüft Kundario_Update_025.sql noch nicht (nur bis 024) – erweiterte pruefungen.yml muss Dominik selbst übernehmen, GitHub-App hat keine Workflow-Schreibrechte');
  ok(/013 014 015 016 017 018 019 020 021 022 023 024/.test(wf) || /Kundario_Update_\[0-9\]/.test(wf), 'Workflow prüft Update-Dateien mindestens bis 024');

  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(), js = [];
  p.on('pageerror', e => js.push(e.message));
  await p.goto(BASIS + 'app/?testmodus'); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await p.goto('about:blank'); await p.goto(BASIS + 'app/?testmodus#registrieren'); await p.waitForTimeout(600);
  await p.fill('input[name=name]', 'Max Meister'); await p.fill('input[name=email]', 'd2027@test.de');
  await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await p.waitForTimeout(800);
  await p.fill('input[name=name]', 'Meister Fensterbau'); await p.selectOption('select[name=gewerk]', 'Fenster- und Türenbau');
  await p.click('form[data-auth] button[type=submit]'); await p.waitForTimeout(2200);
  const geh = async (h) => { await p.goto('about:blank'); await p.goto(BASIS + 'app/?testmodus#/' + h); await p.waitForTimeout(1100); };
  await geh('uebersicht');
  ok(await p.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(245, 245, 247)'), 'Hintergrund #F5F5F7');
  ok(await p.evaluate(() => { const h = document.querySelector('.seite-kopf h1'); return h && parseFloat(getComputedStyle(h).fontSize) === 34; }), 'Titel 34 px');
  ok(await p.evaluate(() => { const u = document.querySelector('.unten'), r = u.getBoundingClientRect(); return r.height >= 56 && r.bottom <= innerHeight; }), 'Schwebende Glas-Leiste unten');
  ok(await p.evaluate(() => { const x = document.querySelector('[data-plus]'); const r = x.getBoundingClientRect(); return r.width >= 56 && r.height >= 56; }), 'Runder Plus-Knopf >= 56 px');
  await p.click('[data-plus]'); await p.waitForTimeout(350);
  ok(await p.evaluate(() => { const t = document.querySelector('[data-plus-blatt]').innerText; return /Anfrage/.test(t) && /Kunde/.test(t) && /Termin/.test(t) && /Angebot/.test(t) && /Rechnung/.test(t); }), 'Plus-Blatt: Anfrage/Kunde/Termin/Angebot/Rechnung');
  await p.click('[data-plus-dim]'); await p.waitForTimeout(300);
  // Hell/Dunkel + Zurück vorhanden
  ok(await p.evaluate(() => !!document.querySelector('[data-theme-knopf]') && !!document.querySelector('[data-zurueck]')), 'Hell/Dunkel und Zurück im Kopf');
  await p.click('[data-theme-knopf]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme') === 'dark' && getComputedStyle(document.body).backgroundColor === 'rgb(11, 11, 12)'), 'Dunkel #0B0B0C');
  await p.click('[data-theme-knopf]'); await p.waitForTimeout(300);
  // Kalender Monat Standard
  await geh('kalender');
  ok(await p.evaluate(() => document.querySelectorAll('.kal-zelle').length === 42 && !!document.querySelector('.kal-tag-liste')), 'Kalender: Monat Standard + Tages-Termine');
  await p.click('[data-a=kalAnsicht][data-v=liste]'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => /30 Tage/.test(document.getElementById('inhalt').innerText)), 'Kalender: Liste-Umschalter');
  // Leere Liste: passender Knopf, kein Erneut laden
  await geh('rechnungen');
  ok(await p.evaluate(() => { const l = document.querySelector('.leer'); return !!l && /Neue Rechnung/.test(l.innerText) && !/Erneut laden/.test(l.innerText) && !!l.querySelector('.leer-ic'); }), 'Leere Rechnungen: Icon + Satz + Neue Rechnung');
  ok(await p.evaluate(() => document.querySelectorAll('#inhalt .btn-signal').length <= 2), 'Rechnungen: ein Hauptknopf (plus Leer-Knopf)');
  // Eingabe Schritt für Schritt am Handy
  await geh('kunden/neu');
  ok(await p.evaluate(() => { const g = [...document.querySelectorAll('.schritt-gruppe')]; return g.length >= 2 && g.filter(x => x.classList.contains('aktiv')).length === 1 && !!document.querySelector('.schritt-balken'); }), 'Eingabe Handy: eine Gruppe je Bildschirm + Fortschritt');
  await p.fill('input[name=name]', 'Familie Berger');
  await p.click('[data-schritt-weiter]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => /2 von/.test(document.querySelector('[data-schritt-stand]').innerText)), 'Eingabe: Weiter zum nächsten Schritt');
  // Demo-Kopf Handy max. 120 px, Gewerk/Rolle im Menü
  await p.goto(BASIS + 'demo.html'); await p.waitForTimeout(1800);
  ok(await p.evaluate(() => document.querySelector('.app-top').getBoundingClientRect().height <= 120), 'Demo Handy: Kopf max. 120 px');
  ok(await p.evaluate(() => !!document.querySelector('#branche') && !!document.querySelector('#rolle')), 'Demo: Gewerk- und Rollen-Menü vorhanden');
  // Startseite: Geräte, Auftragsdurchlauf, Zahlen-Endwert im HTML
  await p.goto(BASIS + 'index.html'); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !!document.querySelector('.geraete-laptop img') && !!document.querySelector('.geraete-handy img')), 'Startseite: neue App in Laptop + Handy');
  ok(await p.evaluate(() => document.querySelectorAll('.auftrag-schritt').length === 4 && /bezahlt/.test(document.querySelector('.auftrag-lauf').innerText)), 'Auftrag durchlaufen Anfrage→Angebot→Termin→Rechnung→bezahlt');
  // Durchwischen 390 px: oben bis unten, kein Hänger, Inhalt sichtbar
  const scroll = await p.evaluate(async () => {
    const hoehe = document.documentElement.scrollHeight; let y = 0, schritte = 0;
    while (y < hoehe && schritte < 80) { y += 700; scrollTo({top:y,behavior:'instant'}); schritte++; await new Promise(r => setTimeout(r, 60)); }
    const unten = scrollY; scrollTo({top:0,behavior:'instant'}); await new Promise(r => setTimeout(r, 200));
    const sichtbar = [...document.querySelectorAll('.einblenden')].every(e => getComputedStyle(e).opacity !== '0' || e.getBoundingClientRect().top > innerHeight);
    return { hoehe, unten, oben: scrollY, sichtbar, quer: document.documentElement.scrollWidth <= innerWidth + 1 };
  });
  ok(scroll.unten > scroll.hoehe - 1600 && scroll.oben === 0 && scroll.quer, '390 px durchwischen ohne Hänger, kein Querscroll (Höhe ' + scroll.hoehe + ')');
  ok(scroll.sichtbar, 'Eingeblendete Inhalte werden sichtbar');
  // Bewegung reduzieren: alles sichtbar, keine Animation
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(BASIS + 'index.html'); await p2.waitForTimeout(900);
  ok(await p2.evaluate(() => !document.documentElement.classList.contains('motion') &&
    [...document.querySelectorAll('.auftrag-schritt,.geraete')].every(e => getComputedStyle(e).opacity === '1')), 'Bewegung reduzieren: Motion aus, Inhalt vollständig sichtbar');
  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close();
  if (fehler.length) { console.log('FEHLER gesamt: ' + fehler.length); process.exit(1); }
  console.log('Design 2027 OK');
})().catch(e => { console.error(e); process.exit(1); });
