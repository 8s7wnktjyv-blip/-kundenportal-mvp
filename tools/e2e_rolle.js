// Ende-zu-Ende-Test: Montagekraft über eine echte Einladung – Startseite, Zeit, Auftrag, Bericht.
// node tools/e2e_rolle.js
const { chromium } = require('playwright');
const { appSchuss } = require('./e2e_hilfen');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const b = await chromium.launch();
  const fehler = [], ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(), js = [];
  p.on('pageerror', e => js.push(e.message));
  p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  await p.addInitScript(() => { window.print = () => { window.__gedruckt = (window.__gedruckt || 0) + 1; }; });
  const warte = (ms = 500) => p.waitForTimeout(ms);
  const dlgOk = async (w = 'ok') => { await p.waitForSelector(`dialog[open] footer button[value="${w}"]`); await p.click(`dialog[open] footer button[value="${w}"]`); await warte(); };
  const geh = async (v) => { await p.goto(BASIS + '?testmodus#/' + v); await warte(700); };
  const text = () => p.evaluate(() => (document.getElementById('inhalt') || {}).innerText.replace(/\s+/g, ' ') || '');
  const toast = () => p.evaluate(() => (document.getElementById('toasts') || {}).innerText || '');
  const abmelden = async () => { await p.evaluate(async () => { await KDB.auth.abmelden(); }); await p.goto('about:blank'); };

  // 1) Geschäftsführung legt Betrieb, Kunde, Auftrag und Termin an und lädt eine Montagekraft ein
  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear()); await p.goto(BASIS + '?testmodus#registrieren'); await warte(600);
  await p.fill('input[name=name]', 'Gabi Firma'); await p.fill('input[name=email]', 'gf-rolle@test.de'); await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]'); await p.click('form[data-auth] button[type=submit]'); await warte(600);
  await p.fill('input[name=name]', 'Elektro Rollenbau'); await p.selectOption('select[name=gewerk]', 'Elektro'); await p.click('form[data-auth] button[type=submit]'); await warte(1500);
  const ids = await p.evaluate(async () => {
    const k = await K.neu('kunden', { name: 'Familie Roll', ansprechpartner: 'Frau Roll', telefon: '0911 555444', strasse: 'Rollenweg 7', plz: '91054', ort: 'Erlangen' });
    const au = await K.neu('auftraege', { nr: 'AU-ROLL-1', kunde_id: k.id, titel: 'Steckdosen tauschen', status: 'in_arbeit', wert_netto: 480, ort: 'Rollenweg 7, 91054 Erlangen' });
    const h = new Date(); h.setHours(8, 0, 0, 0);
    await K.neu('termine', { auftrag_id: au.id, kunde_id: k.id, titel: 'Steckdosen tauschen', art: 'ausfuehrung', ort: 'Rollenweg 7, 91054 Erlangen', beginn: h.toISOString(), ende: new Date(+h + 4 * 36e5).toISOString(), mitarbeiter: [K.ctx.user.id], kunde_sichtbar: true });
    return { au: au.id, kunde: k.id };
  });
  await geh('team');
  await p.click('[data-a=einladen]'); await warte(400);
  await p.fill('dialog[open] [name=name]', 'Momo Monteur'); await p.fill('dialog[open] [name=email]', 'monteur-rolle@test.de'); await p.selectOption('dialog[open] [name=rolle]', 'monteur'); await dlgOk(); await warte(600);
  const einladung = await p.evaluate(async () => (await K.liste('einladungen'))[0].token);
  ok(!!einladung, 'Einladung für die Montagekraft angelegt');
  await abmelden();

  // 2) Montagekraft nimmt die Einladung an – echter Ablauf über den Einladungslink
  await p.goto(BASIS + '?testmodus&einladung=' + einladung + '#registrieren'); await warte(700);
  await p.fill('input[name=name]', 'Momo Monteur'); await p.fill('input[name=email]', 'monteur-rolle@test.de'); await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]'); await p.click('form[data-auth] button[type=submit]'); await warte(1800);
  ok(await p.evaluate(async () => (await K.liste('mitglieder')).some(m => m.email === 'monteur-rolle@test.de' && m.rolle === 'monteur')), 'Montagekraft ist über den Einladungslink im Team');
  ok(await p.evaluate(() => K.ctx.ich.rolle === 'monteur'), 'Die Sitzung läuft als Montagekraft, nicht als umgeschriebene Rolle');
  // Der Termin gehört jetzt der Montagekraft (die Geschäftsführung kannte ihre Kennung beim Anlegen noch nicht)
  await p.evaluate(async () => { const t = (await KDB.liste('termine'))[0]; if (t) await KDB.aendern('termine', t.id, { mitarbeiter: [K.ctx.user.id] }); });

  // 3) B1: Startseite zeigt nur den eigenen Tag
  await geh('uebersicht');
  const start = await text();
  ok(/Mein Tag/.test(start) && /Meine Termine heute/.test(start) && /Steckdosen tauschen/.test(start), 'B1: Startseite zeigt die eigenen Termine heute');
  ok(/Zeit starten/.test(start) && /Bericht schreiben/.test(start), 'B1: Zeit und Bericht stehen auf der Startseite');
  ok(!/€/.test(start) && !/Neuer Auftrag/.test(start) && !/Umsatz/.test(start), 'B1: Kein Umsatz, keine Preise, kein „Neuer Auftrag“');
  ok(await p.evaluate(() => document.querySelectorAll('#inhalt .btn-signal').length === 1), 'B1: Genau ein hervorgehobener Hauptknopf');
  ok(await p.evaluate(() => [...document.querySelectorAll('.unten a')].map(a => a.dataset.v).join() === 'uebersicht,kalender,zeiten,berichte'), 'B1: Untere Leiste zeigt nur die Montage-Bereiche');
  await appSchuss(p, 'B1-mein-tag-montagekraft');

  // 4) B3: Zeit starten, Pause beim Stoppen, Zusammenfassung am Tagesende
  await p.click('[data-a=zeitStart]'); await warte(700);
  ok(/Zeit stoppen/.test(await text()), 'B3: Nach dem Start erscheint der Stopp-Knopf');
  await p.click('[data-a=gehen]'); await warte(400);
  ok(/Pause/.test(await p.locator('dialog[open]').innerText()), 'B3: Beim Stoppen fragt Kundario die Pause ab');
  await dlgOk(); await warte(600);
  ok(await p.evaluate(async () => (await K.liste('zeiten')).some(z => z.user_id === K.ctx.user.id && z.ende)), 'B3: Zeit ist gestoppt und gespeichert');
  ok(/heute erfasst/.test(await text()), 'B3: Tageszusammenfassung zeigt die erfassten Stunden');

  // 5) B2: Auftrag mit Adresse, Ansprechpartner, Aufgabe und Fotos
  await geh('auftraege/' + ids.au);
  const auftrag = await text();
  ok(/Rollenweg 7/.test(auftrag) && (await p.locator('a[href*="openstreetmap.org/search"], a[href*="maps/dir"]').count()) > 0, 'B2: Adresse mit Karte/Navigation');
  ok(/Frau Roll/.test(auftrag) && (await p.locator('a[href^="tel:"]').count()) > 0, 'B2: Ansprechpartner mit Anruf per Tipp');
  await p.click('.tabs a[href$="/aufgaben"]'); await warte(700);
  ok((await text()).includes('Aufgaben'), 'B2: Aufgaben am Auftrag');
  await p.click('.tabs a[href$="/berichte"]'); await warte(700);
  ok(/Bericht/.test(await text()), 'B2: Berichte und Fotos am Auftrag');

  // 6) B4: Offline erfassen, Hinweis zeigen, bei Netz nachsenden
  await p.click('.tabs a[href$="/berichte"]'); await warte(400);
  await p.click('a[href*="/berichte/neu/"]'); await warte(700);
  await p.fill('#ber-form [name=stunden]', '1'); await p.fill('#ber-form [name=taetigkeit]', 'Steckdosen geprüft');
  await p.click('#ber-form button[type=submit]'); await warte(800);
  const bericht = await p.evaluate(async () => (await K.liste('berichte'))[0].id);
  ok(!!bericht, 'B4: Bericht auf der Baustelle erfasst');
  await p.context().setOffline(true); await warte(600);
  ok(await p.evaluate(() => { const b = document.getElementById('offline-band'); return !!b && /Offline/.test(b.innerText) && /wird später gesendet/.test(b.innerText); }), 'B4: Hinweis „Offline – wird später gesendet“');
  await p.evaluate(async (id) => { K.inWarteschlange({ art: 'bericht', id: id, daten: { taetigkeit: 'Offline nachgetragen', stunden: 1 } }); }, bericht);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem('kundario-warteschlange')) || []).length === 1), 'B4: Eintrag liegt offline auf dem Gerät');
  await p.context().setOffline(false); await warte(2000);
  ok(await p.evaluate(async (id) => { const b = await KDB.eins('berichte', id); const q = JSON.parse(localStorage.getItem('kundario-warteschlange')) || []; return b.taetigkeit === 'Offline nachgetragen' && q.length === 0; }, bericht), 'B4: Bei Netz wird der Eintrag nachgesendet');

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close(); console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN'); process.exit(fehler.length ? 1 : 0);
})();
