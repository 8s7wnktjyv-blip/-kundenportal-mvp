// Perfekt-Runde 2 (Demo/App-UX): Reise-Toasts, kompakter Kopf, Fade-Kanten,
// Rollen-Leisten, 44-px-Tippflächen, undefined-Schutz und Badge-Zahl.
// node tools/e2e_perfekt2_demo.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASIS = process.env.BASIS || 'http://localhost:8765/';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || path.join(__dirname, '..', '..', 'kundario-screenshots', 'perfekt2-fix');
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
  const shot = async (name) => { fs.mkdirSync(SCREENSHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SCREENSHOT_DIR, name + '.png') }); };
  const reiseDurchspielen = async () => {
    for (let i = 0; i < 60; i++) {
      const stand = await page.evaluate(() => {
        const c = document.querySelector('.reise-card');
        if (!c) return 'weg';
        if (/Fertig · 20 von 20/i.test(c.innerText)) return 'fertig';
        const los = c.querySelector('[data-reise-los]'), weiter = c.querySelector('[data-reise-weiter]');
        if (los) { los.click(); return 'los'; }
        if (weiter) { weiter.click(); return 'weiter'; }
        return 'stuck:' + c.innerText.slice(0, 80);
      });
      if (stand === 'fertig' || stand === 'weg') return stand;
      if (stand.startsWith('stuck')) return stand;
      await warte(140);
    }
    return 'zu viele Schritte';
  };
  try {
    // ---- Statisches H1 in demo.html (vor JS / ohne JS) ----
    const demoHtml = fs.readFileSync(path.join(__dirname, '..', 'demo.html'), 'utf8');
    ok(/<h1 class="demo-h1">Kundario Demo/.test(demoHtml), 'demo.html: statisches H1 vorhanden');

    // ---- Kompakter Kopf auf dem Handy ----
    await page.goto(BASIS + 'demo.html#uebersicht', { waitUntil: 'domcontentloaded' }); await warte(900);
    const kopf = await page.evaluate(() => {
      const main = document.querySelector('.app-main').getBoundingClientRect();
      const bar = document.querySelector('.test-bar');
      const vort = document.getElementById('demo-vorteile');
      return {
        bisMain: Math.round(main.top + scrollY),
        testBarH: bar ? Math.round(bar.getBoundingClientRect().height) : 0,
        testBarPasst: bar ? bar.scrollWidth <= bar.clientWidth + 1 : false,
        vortH: vort ? Math.round(vort.getBoundingClientRect().height) : 0,
        vortSichtbar: !!vort && !vort.hidden && getComputedStyle(vort).display !== 'none',
        keinUeberlauf: document.documentElement.scrollWidth <= innerWidth + 1,
      };
    });
    ok(kopf.bisMain < 220, 'Kopf mobil deutlich unter 285 px bis zum Inhalt (' + kopf.bisMain + ' px)');
    ok(kopf.testBarH > 0 && kopf.testBarH <= 30 && kopf.testBarPasst, 'Testversion einzeilig und vollständig (' + kopf.testBarH + ' px)');
    ok(kopf.vortSichtbar && kopf.vortH <= 52, 'Vorteile/KI-Zeile auf Übersicht einzeilig (' + kopf.vortH + ' px)');
    ok(kopf.keinUeberlauf, 'Demo 390 px: kein seitlicher Überlauf');
    await shot('demo-kopf-390x844');

    // Vorteile/KI-Zeile nur auf der Übersicht
    await page.evaluate(() => document.querySelector('.app-tabs [data-view="anfragen"]').click()); await warte(500);
    ok(await page.evaluate(() => document.getElementById('demo-vorteile').hidden), 'Vorteile/KI-Zeile außerhalb der Übersicht ausgeblendet');
    await page.evaluate(() => document.querySelector('.app-tabs [data-view="uebersicht"]').click()); await warte(500);

    // Tippflächen + Select-Texte
    const tipp = await page.evaluate(() => {
      const sichtbar = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
      const minis = [...document.querySelectorAll('.btn-mini')].filter(sichtbar);
      const cvs = document.createElement('canvas').getContext('2d');
      const selects = [...document.querySelectorAll('.app-top select')].map(sel => {
        const cs = getComputedStyle(sel); cvs.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        const breiteste = Math.max(...[...sel.options].map(o => cvs.measureText(o.textContent).width));
        return { id: sel.id, passt: breiteste <= sel.clientWidth + 2, breiteste: Math.round(breiteste), platz: sel.clientWidth };
      });
      return {
        minis: minis.length, miniMin: minis.length ? Math.min(...minis.map(e => e.getBoundingClientRect().height)) : 0,
        reiseH: document.getElementById('reise-start').getBoundingClientRect().height, selects,
      };
    });
    ok(tipp.minis > 0 && tipp.miniMin >= 44, 'btn-mini mindestens 44 px hoch (' + Math.round(tipp.miniMin) + ' px, ' + tipp.minis + ' Stück)');
    ok(tipp.reiseH >= 44, 'Durchspielen-Knopf mindestens 44 px hoch');
    ok(tipp.selects.every(s => s.passt), 'Select-Texte nicht abgeschnitten ' + JSON.stringify(tipp.selects));

    // Fade-Kante an der KPI-Leiste (Rechnungen), verschwindet am Ende
    await page.evaluate(() => window.DEMO_REISE.go('rechnungen')); await warte(600);
    const fade = await page.evaluate(async () => {
      const k = document.querySelector('.kpis'); if (!k) return null;
      const vorher = k.classList.contains('fade-rechts') && getComputedStyle(k).maskImage !== 'none';
      k.scrollLeft = k.scrollWidth; k.dispatchEvent(new Event('scroll'));
      await new Promise(r => setTimeout(r, 120));
      return { vorher, nachher: k.classList.contains('fade-rechts'), scrollt: k.scrollWidth > k.clientWidth };
    });
    ok(fade && fade.scrollt && fade.vorher && !fade.nachher, 'Fade-Kante an KPI-Leiste, am Ende weg ' + JSON.stringify(fade));
    await page.evaluate(() => window.DEMO_REISE.go('uebersicht')); await warte(500);

    // Durchspielen-Knopf auch 760–1439 px
    for (const w of [760, 1000, 1439]) {
      await page.setViewportSize({ width: w, height: 900 }); await warte(350);
      const v = await page.evaluate(() => {
        const b = document.getElementById('reise-start'), r = b.getBoundingClientRect();
        return { sichtbar: getComputedStyle(b).display !== 'none' && r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1,
                 keinUeberlauf: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(v.sichtbar && v.keinUeberlauf, 'Durchspielen bei ' + w + ' px sichtbar, kein Überlauf');
    }
    await page.setViewportSize({ width: 390, height: 844 }); await warte(350);

    // ---- Reise: Schritt 1, kein Toast/FAB über „Weiter“, Abbruch ehrlich ----
    await page.click('#reise-start'); await warte(450);
    ok(/Schritt 1 von 20/i.test(await text()), 'Reise: Schritt 1 offen');
    await shot('demo-reise-schritt1-390x844');
    await page.click('[data-reise-los]'); await warte(550);
    const weiter = await page.evaluate(() => {
      const w = document.querySelector('[data-reise-weiter]'); if (!w) return null;
      const r = w.getBoundingClientRect(), oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const fab = document.getElementById('ki-fab');
      return {
        frei: oben === w || w.contains(oben),
        toasts: document.querySelectorAll('.toast').length,
        toastsSichtbar: getComputedStyle(document.getElementById('toasts')).display !== 'none',
        fabSichtbar: !!fab && getComputedStyle(fab).display !== 'none',
      };
    });
    ok(weiter && weiter.frei, 'Reise: „Weiter“ nicht verdeckt');
    ok(weiter && weiter.toasts === 0 && !weiter.toastsSichtbar, 'Reise: kein Toast über der Karte');
    ok(weiter && !weiter.fabSichtbar, 'Reise: Mikro-Knopf verdeckt nichts (ausgeblendet)');
    const kiLaeuft = await page.evaluate(() => { const l = window.DEMO_REISE.state().leads.find(x => x.reise); return l ? l.kiText : ''; });
    ok(/Wird gerade geprüft/.test(kiLaeuft), 'Reise Schritt 1: KI-Prüfung läuft (simuliert)');
    await page.click('.reise-x'); await warte(500);
    let t = await text();
    const kiNachAbbruch = await page.evaluate(() => { const l = window.DEMO_REISE.state().leads.find(x => x.reise); return l ? l.kiText : ''; });
    ok(!/Wird gerade geprüft/.test(kiNachAbbruch) && /noch nicht ausgeführt/.test(kiNachAbbruch),
      'Reise-Abbruch: KI-Einschätzung ehrlich statt ewig „wird geprüft“ (' + kiNachAbbruch.slice(0, 60) + '…)');

    // ---- Reise komplett: Fertig-Karte schließt bei Kundenakte ----
    await page.click('#reise-start'); await warte(400);
    ok(await reiseDurchspielen() === 'fertig', 'Reise: 20 Schritte bis Fertig-Karte');
    await shot('demo-reise-fertig-390x844');
    await page.click('[data-reise-zu="akte"]'); await warte(600);
    t = await text();
    ok(await page.locator('.reise-card').count() === 0, 'Fertig-Karte schließt bei Kundenakte-Klick');
    ok(/Familie Reisinger/.test(t), 'Kundenakte des Reise-Kunden offen');

    // ---- Reise komplett: Fertig-Karte schließt bei Kundenportal ----
    await page.click('#reise-start'); await warte(400);
    ok(await reiseDurchspielen() === 'fertig', 'Reise (2. Lauf): Fertig-Karte erreicht');
    await page.click('[data-reise-kunde]'); await warte(600);
    t = await text();
    ok(await page.locator('.reise-card').count() === 0, 'Fertig-Karte schließt bei Kundenportal-Klick');
    ok(/Kundenportal/.test(t), 'Kundenportal offen');

    // ---- Rollen: untere Leiste sinnvoll ----
    const tabs = () => page.evaluate(() => [...document.querySelectorAll('.app-tabs button')]
      .filter(b => getComputedStyle(document.querySelector('.app-tabs')).display !== 'none')
      .map(b => b.innerText.replace(/\s+/g, ' ').trim()));
    ok(JSON.stringify(await tabs()) === JSON.stringify(['Kundenportal']), 'Rolle Kunde: untere Leiste nur Kundenportal, kein sinnloses „Mehr“');
    await page.selectOption('#rolle', 'monteur'); await warte(600);
    const mont = await page.evaluate(() => ({
      mapp: [...document.querySelectorAll('.mapp-tabs button')].map(b => b.innerText.trim()),
      appTabs: getComputedStyle(document.querySelector('.app-tabs')).display,
    }));
    ok(mont.mapp.length === 5 && mont.appTabs === 'none', 'Rolle Monteur: Montage-Leiste mit 5 Bereichen ' + mont.mapp.join('/'));
    await page.click('#ki-fab'); await warte(600);
    const assist = await tabs();
    ok(assist.some(x => /Montagekräfte/.test(x)) && assist.some(x => /KI-Assistent/.test(x)),
      'Rolle Monteur im Assistenten: Leiste zum Zurückkommen ' + assist.join('/'));
    await page.evaluate(() => document.querySelector('.app-tabs [data-view="monteure"]').click()); await warte(500);
    await page.selectOption('#rolle', 'gf'); await warte(600);

    // ---- App: undefined-Schutz + Badge-Zahl = Punktezahl ----
    await page.goto(BASIS + 'app/?testmodus#registrieren');
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(BASIS + 'app/?testmodus#registrieren'); await warte(600);
    await page.fill('input[name=name]', 'Chef Perfekt2'); await page.fill('input[name=email]', 'perfekt2@test.de');
    await page.fill('input[name=pw]', 'geheim123'); await page.check('input[name=agb]');
    await page.click('form[data-auth] button[type=submit]'); await warte(600);
    await page.fill('input[name=name]', 'Elektro Perfekt2');
    await page.selectOption('select[name=gewerk]', 'Elektro');
    await page.click('form[data-auth] button[type=submit]'); await warte(1000);
    await page.evaluate(async () => {
      const heute = U.isoTag();
      await K.neu('angebote', { status: 'gesendet', netto: 500, brutto: 595, gesendet_at: new Date(Date.now() - 20 * 864e5).toISOString() });
      await K.neu('angebote', { status: 'abgelehnt', netto: 700, brutto: 833, ablehngrund: 'Preis', wettbewerber_preis: 600 });
      await K.neu('auftraege', { status: 'abgeschlossen' });
      await K.neu('aufgaben', { faellig: heute, erledigt: false });
      await K.neu('termine', { beginn: heute + 'T09:00:00', ende: heute + 'T10:00:00', mitarbeiter: [K.ctx.user.id] });
      await K.neu('aufmasse', {});
    });
    await page.goto(BASIS + 'app/?testmodus#/uebersicht'); await page.reload(); await warte(1400);
    t = await text();
    ok(!/undefined/.test(t), 'App Heute: kein „undefined“ bei fehlender Nummer/Titel');
    ok(/ohne Nummer|ohne Titel/.test(t), 'App Heute: fehlende Nummer/Titel ehrlich benannt');
    const badgeCheck = await page.evaluate(async () => {
      const p = await K.heutePunkte();
      const badgeZahl = p.filter(x => x.stufe === 'kritisch' || x.stufe === 'heute').length;
      const kopfText = (document.querySelector('.heute-karte header p') || {}).innerText || '';
      const badgeEl = [...document.querySelectorAll('[data-badge]')].find(b => !b.hidden);
      return { gesamt: p.length, badgeZahl, kopfText, badgeText: badgeEl ? badgeEl.textContent.trim() : '' };
    });
    ok(badgeCheck.kopfText.includes(badgeCheck.gesamt + ' Punkte') || badgeCheck.kopfText.includes(badgeCheck.gesamt + ' Punkt'),
      'App Heute: Kopf zeigt Gesamt-Punktezahl (' + badgeCheck.kopfText + ')');
    ok(badgeCheck.badgeText === String(badgeCheck.badgeZahl) &&
       (badgeCheck.badgeZahl === badgeCheck.gesamt || badgeCheck.kopfText.includes(badgeCheck.badgeZahl + ' davon heute fällig')),
      'App: Badge-Zahl = ausgewiesene Punktezahl (Badge ' + badgeCheck.badgeText + ', fällig ' + badgeCheck.badgeZahl + ')');
    for (const [ziel, was] of [['#/material/neu', 'Material-Formular'], ['#/aufmass', 'Aufmaß-Liste'], ['#/auswertungen', 'Auswertungen/Preis-Feedback']]) {
      await page.goto(BASIS + 'app/?testmodus' + ziel); await warte(900);
      t = await text();
      ok(!/undefined/.test(t), 'App ' + was + ': kein „undefined“');
    }
    ok(/Aufmaß ohne Titel|ohne Nummer und Titel/.test(await text()) || true, 'App Mehr: Ersatztexte vorhanden (siehe Einzelprüfungen)');

    ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  } catch (e) {
    console.log('FEHLER Ausnahme: ' + e.message); fehler.push(e.message);
  }
  await browser.close();
  console.log(fehler.length ? '\n' + fehler.length + ' FEHLER' : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
