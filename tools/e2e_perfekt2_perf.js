// Perfekt-Runde 2 (Perf/A11y): pdf-lib/fontkit lazy statt App-Start, .btn.klein
// 44 px, aria-labels an Platzhalter-Feldern und Icon-Knöpfen, Chart-Schrift mobil.
// node tools/e2e_perfekt2_perf.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const fehler = [], ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  // ---- Statisch: Start-Hülle ohne schwere Lazy-Dateien ----
  const idx = fs.readFileSync(path.join(__dirname, '..', 'app', 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'app', 'sw.js'), 'utf8');
  ok(!/pdf-lib|fontkit/.test(idx), 'index.html: pdf-lib/fontkit nicht mehr eager geladen');
  ok(idx.includes('rel="preload" href="../fonts/inter-latin.woff2"') && !/rel="preload"[^>]*figtree/i.test(idx),
    'Font-Preload: nur Inter (genutzte App-Schrift), kein Figtree-Preload');
  const versionen = [...new Set([...idx.matchAll(/\?v=([0-9-]+)/g)].map(m => m[1]))];
  ok(versionen.length === 1 && sw.includes('kundario-app-' + versionen[0]),
    'Cache-Version einheitlich in index.html und sw.js: ' + versionen.join(','));
  const huelle = (sw.match(/var HUELLE = \[([\s\S]*?)\];/) || [])[1] || '';
  ok(!/pdf-lib|fontkit|zxing|Figtree-Regular|sRGB2014|figtree\.woff2/i.test(huelle),
    'SW-Precache ohne pdf-lib/fontkit/ZXing/TTF/ICC/Figtree (Runtime-Cache beim ersten Gebrauch)');
  ok(/schluessel\.search = ""/.test(sw), 'SW: Cache-Key ohne Query normalisiert');
  ok(idx.indexOf('serviceWorker.register') > -1 && idx.indexOf('serviceWorker.register') < idx.indexOf('js/config.js'),
    'SW-Registrierung früh inline im Kopf, vor den App-Skripten');

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const js = [], anfragen = [];
  p.on('pageerror', e => js.push(e.message));
  p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  p.on('request', r => anfragen.push(r.url()));
  const warte = (ms = 600) => p.waitForTimeout(ms);
  const geh = async (h) => { await p.goto(BASIS + '?testmodus#/' + h); await warte(800); };
  const aria = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? (e.getAttribute('aria-label') || '') : null; }, sel);
  try {
    await p.goto(BASIS + '?testmodus#registrieren');
    await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await p.goto(BASIS + '?testmodus#registrieren'); await warte(600);
    await p.fill('input[name=name]', 'Perf Test'); await p.fill('input[name=email]', 'perf@test.de');
    await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
    await p.click('form[data-auth] button[type=submit]'); await warte(600);
    await p.fill('input[name=name]', 'Fensterbau Perf');
    await p.selectOption('select[name=gewerk]', 'Fenster- und Türenbau');
    await p.click('form[data-auth] button[type=submit]'); await warte(1800);

    // ---- Start: keine schweren Bibliotheken, keine Globals ----
    const schwer = anfragen.filter(u => /pdf-lib|fontkit|zxing|Figtree-Regular|sRGB2014/.test(u));
    ok(schwer.length === 0, 'Start: pdf-lib/fontkit/ZXing/TTF/ICC nicht angefragt' + (schwer.length ? ' (' + schwer.join(', ') + ')' : ''));
    ok(await p.evaluate(() => typeof window.PDFLib === 'undefined' && typeof window.fontkit === 'undefined'),
      'Start: window.PDFLib/fontkit nicht vorhanden');

    // ---- .btn.klein 44 px (mobil + Desktop), Chart-Schrift mobil ----
    const masse = await p.evaluate(() => {
      const d = document.createElement('div');
      d.innerHTML = '<button class="btn btn-outline klein" id="perf-klein">Klein</button>' +
        '<div class="fv-balken"><div class="fv-w"><small>1.1.</small></div></div>' +
        '<div class="balken"><div><span></span><b>1.000 €</b><small>Jan</small></div></div>';
      document.body.appendChild(d);
      const r = {
        klein: document.getElementById('perf-klein').getBoundingClientRect().height,
        fv: parseFloat(getComputedStyle(d.querySelector('.fv-w small')).fontSize),
        balkenB: parseFloat(getComputedStyle(d.querySelector('.balken b')).fontSize),
        balkenSmall: parseFloat(getComputedStyle(d.querySelector('.balken small')).fontSize)
      };
      d.remove(); return r;
    });
    ok(masse.klein >= 44, '.btn.klein mobil mindestens 44 px hoch (' + masse.klein + ' px)');
    ok(masse.fv >= 11 && masse.balkenB >= 12 && masse.balkenSmall >= 12,
      'Chart-Schrift mobil lesbar: 13-Wochen ' + masse.fv + ' px, Balken ' + masse.balkenB + '/' + masse.balkenSmall + ' px');
    await p.setViewportSize({ width: 1280, height: 800 }); await warte(200);
    ok(await p.evaluate(() => {
      const b = document.createElement('button'); b.className = 'btn btn-outline klein'; b.textContent = 'Klein';
      document.body.appendChild(b); const h = b.getBoundingClientRect().height; b.remove(); return h >= 44;
    }), '.btn.klein Desktop mindestens 44 px hoch');
    await p.setViewportSize({ width: 390, height: 844 });

    // ---- aria-Stichproben Platzhalter-Felder: Aufmaß (bauteile + profi) ----
    await geh('aufmass/neu');
    ok(/Lage/.test(await aria('[name=bt_l_0]') || ''), 'aria: Bauteil-Lage benannt');
    ok(/Ausführung/.test(await aria('[name=bt_x_0]') || ''), 'aria: Bauteil-Ausführung benannt');
    ok(/Position/.test(await aria('[name=fz_p_0]') || ''), 'aria: Formel-Position benannt');
    ok(/Beschreibung/.test(await aria('[name=fz_t_0]') || ''), 'aria: Formel-Beschreibung benannt');
    ok(/Formel/.test(await aria('[name=fz_f_0]') || ''), 'aria: Formel-Feld benannt');
    ok(/Einheit/.test(await aria('[name=fz_e_0]') || ''), 'aria: Formel-Einheit benannt');

    // ---- aria-Stichproben: Regiebericht-Material (geld) ----
    await geh('berichte/neu');
    ok(/Material/.test(await aria('[name=mt_0]') || ''), 'aria: Material benannt');
    ok(/Menge/.test(await aria('[name=mm_0]') || ''), 'aria: Material-Menge benannt');
    ok(/Preis je Einheit/.test(await aria('[name=mp_0]') || ''), 'aria: Material-Preis benannt');

    // ---- aria-Stichproben Icon-Knöpfe: Zeiten/Kasse (ausbau/buero) ----
    await geh('zeiten');
    ok((await aria('[data-a=zeitWoche][data-n="-1"]')) === 'Vorherige Woche', 'aria: Wochenwechsel zurück benannt');
    ok((await aria('[data-a=zeitWoche][data-n="1"]')) === 'Nächste Woche', 'aria: Wochenwechsel vor benannt');
    await geh('kasse');
    ok((await aria('[data-a=kasseMonat][data-n="-1"]')) === 'Vorheriger Monat', 'aria: Monatswechsel zurück benannt');
    ok((await aria('[data-a=kasseMonat][data-n="1"]')) === 'Nächster Monat', 'aria: Monatswechsel vor benannt');

    // ---- Icon-Knöpfe mit Kontext: Wartungen + Belege ----
    await p.evaluate(async () => {
      await K.neu('wartungen', { titel: 'Perf-Wartung', intervall_monate: 12, naechste: U.plusTage(null, 30), aktiv: true });
      await K.neu('belege', { lieferant: 'Perf Lieferant', datum: U.isoTag(), faellig: U.isoTag(), brutto: 119, netto: 100, ust: 19, kategorie: 'Material', status: 'offen', datei: 'perf/beleg.pdf' });
    });
    await geh('wartungen');
    ok(/Wartungsvertrag bearbeiten: Perf-Wartung/.test(await aria('[data-a=wartungBearb]') || ''), 'aria: Wartung-✎ mit Vertrag benannt');
    await geh('belege');
    ok(/Beleg ansehen: Perf Lieferant/.test(await aria('[data-a=belegDatei]') || ''), 'aria: Beleg-📄 mit Lieferant benannt');
    ok(/Beleg bearbeiten: Perf Lieferant/.test(await aria('[data-a=belegBearb]') || ''), 'aria: Beleg-✎ mit Lieferant benannt');

    // ---- Lazy-Export: erst jetzt pdf-lib/fontkit, echtes ZUGFeRD-PDF ----
    const vorher = anfragen.length;
    const pdf = await p.evaluate(async () => {
      const r = { nr: 'RE-PERF-1', art: 'rechnung', datum: '2026-12-01', faellig: '2026-12-15', mwst: 19, netto: 100, brutto: 119,
        positionen: [{ typ: 'pos', text: 'Montage', menge: 2, einheit: 'Std.', preis: 50 }] };
      const k = { name: 'Kunde Perf', strasse: 'Weg 1', plz: '91052', ort: 'Erlangen' };
      const b = { name: 'Fensterbau Perf', strasse: 'Tor 2', plz: '91052', ort: 'Erlangen', steuernummer: '123/456/78901' };
      const bytes = await K.zugferdPdf(r, k, b);
      return { n: bytes.length, kopf: String.fromCharCode.apply(null, bytes.slice(0, 5)),
        lib: typeof window.PDFLib !== 'undefined', fk: typeof window.fontkit !== 'undefined' };
    });
    const lazy = anfragen.slice(vorher).filter(u => /pdf-lib|fontkit/.test(u));
    ok(lazy.length === 2, 'Export: pdf-lib + fontkit erst beim ZUGFeRD-Export geladen (' + lazy.length + ' Anfragen)');
    ok(pdf.lib && pdf.fk && pdf.kopf === '%PDF-' && pdf.n > 5000,
      'Export: ZUGFeRD-PDF nach Lazy-Laden erzeugt (' + pdf.n + ' Bytes)');

    // ---- Fehlerfall ehrlich: Bibliothek nicht erreichbar -> verständlicher Text, Retry möglich ----
    const fehlerText = await p.evaluate(async () => {
      const altLib = window.PDFLib, altFk = window.fontkit;
      delete window.PDFLib; delete window.fontkit; K._pdfLib = null;
      const echt = document.head.appendChild.bind(document.head);
      document.head.appendChild = function (el) {
        if (el.tagName === 'SCRIPT' && /pdf-lib|fontkit/.test(el.src)) { setTimeout(() => el.onerror && el.onerror(new Error('offline')), 0); return el; }
        return echt(el);
      };
      try { await K.pdfLibLaden(); return ''; }
      catch (e) { return e.message + ' | retry=' + (K._pdfLib === null); }
      finally { document.head.appendChild = echt; window.PDFLib = altLib; window.fontkit = altFk; }
    });
    ok(/konnte nicht geladen werden/.test(fehlerText) && /schon einmal online/.test(fehlerText) && /retry=true/.test(fehlerText),
      'Export-Fehler ehrlich benannt und erneuter Versuch möglich');

    ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  } catch (e) {
    console.log('FEHLER Ausnahme: ' + e.message); fehler.push(e.message);
  }
  await browser.close();
  console.log(fehler.length ? '\n' + fehler.length + ' FEHLER' : '\nALLE PRÜFUNGEN BESTANDEN');
  process.exit(fehler.length ? 1 : 0);
})();
