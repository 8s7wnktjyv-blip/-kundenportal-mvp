// Ende-zu-Ende-Test: Von der Anfrage bis zum gesendeten Angebot in höchstens 6 Taps.
// node tools/e2e_schnell.js
const { chromium } = require('playwright');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const b = await chromium.launch();
  const fehler = [], ok = (bed, was) => { console.log((bed ? 'OK  ' : 'FEHLER ') + was); if (!bed) fehler.push(was); };
  const p = await (await b.newContext({ viewport: { width: 1360, height: 900 } })).newPage(), js = [];
  require('./e2e_hilfen').mehrMenue(p);
  const { appSchuss } = require('./e2e_hilfen');
  p.on('pageerror', e => js.push(e.message));
  p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  const warte = (ms = 500) => p.waitForTimeout(ms);
  const geh = async (v) => { await p.goto(BASIS + '?testmodus#/' + v); await warte(800); };

  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear());
  await p.goto(BASIS + '?testmodus#registrieren'); await warte(600);
  await p.fill('input[name=name]', 'Sven Schnell'); await p.fill('input[name=email]', 'schnell@test.de'); await p.fill('input[name=pw]', 'geheim123'); await p.check('input[name=agb]');
  await p.click('form[data-auth] button[type=submit]'); await warte(700);
  await p.fill('input[name=name]', 'Elektro Schnell'); await p.selectOption('select[name=gewerk]', 'Elektro'); await p.click('form[data-auth] button[type=submit]'); await warte(1500);

  // Katalog mit den eigenen Preisen – daraus kommt der Angebotsvorschlag
  const ids = await p.evaluate(async () => {
    for (const [t, pr] of [['Steckdose tauschen', 45], ['Leitung verlegen', 12.5], ['Anfahrt Pauschale', 39]])
      await K.neu('artikel', { typ: 'leistung', text: t, einheit: 'Stk.', preis: pr, aktiv: true });
    const k = await K.neu('kunden', { name: 'Familie Schnell', email: 'kunde@example.org', telefon: '0911 123456' });
    const a = await K.neu('anfragen', { betreff: '3 Steckdosen tauschen', beschreibung: 'Küche, drei Steckdosen bitte tauschen.', kunde_id: k.id, kanal: 'telefon', status: 'neu' });
    return { anfrage: a.id, kunde: k.id };
  });

  // C1: Taps zählen – Anfrage öffnen, Vorschlag, Entwurf, senden, bestätigen
  await geh('anfragen');
  let tipps = 0;
  const tipp = async (sel) => { await p.click(sel); tipps++; await warte(700); };
  await tipp('a[href="#/anfragen/' + ids.anfrage + '"]');
  await tipp('#inhalt [data-a=angebotVorschlag]');
  await tipp('dialog[open] footer button[value=ok]');
  await tipp('#inhalt [data-a=angebotSenden]');
  await tipp('dialog[open] footer button[value=link]');
  const angebot = await p.evaluate(async (kid) => (await K.liste('angebote', { wo: { kunde_id: kid } }))[0], ids.kunde);
  ok(!!angebot && angebot.status === 'gesendet', 'C1: Angebot ist nach ' + tipps + ' Taps gesendet');
  ok(tipps <= 6, 'C1: Höchstens 6 Taps von der Anfrage bis zum gesendeten Angebot (' + tipps + ')');

  // C2: Katalogsuche mit Tippfehler, zuletzt genutzte Position oben
  const entwurf = await p.evaluate(async (kid) => K.neu('angebote', { nr: await K.nr('AN'), kunde_id: kid, titel: 'Katalogtest', mwst: K.mwst(), positionen: [{ id: U.uuid(), typ: 'pos', text: '', menge: 1, einheit: 'Stk.', preis: 0 }] }), ids.kunde);
  await geh('angebote/' + entwurf.id);
  ok(await p.locator('[data-pe=katalog]').count() === 1, 'C2: Angebot hat den Knopf „Aus Katalog“');
  ok(await p.evaluate(() => K.sucheTrifft('Steckdose tauschen', 'Steckdsoe') && !K.sucheTrifft('Steckdose tauschen', 'Leitung')), 'C2: Suche toleriert einen Tippfehler');
  const zuletzt = await p.evaluate(async () => { const ids = await K.zuletztArtikel(); const alle = await K.liste('artikel', { wo: { aktiv: true } }); const erstes = alle.filter(a => a.id === ids[0])[0] || {}; return { anz: ids.length, text: erstes.text || '' }; });
  ok(zuletzt.anz > 0 && /Steckdose/.test(zuletzt.text), 'C2: Zuletzt genutzte Position steht oben (' + JSON.stringify(zuletzt) + ')');

  // C2b: Klick auf „Aus Katalog“ – Dialog sofort sichtbar, Daten kommen erst danach
  await p.evaluate(() => {
    const alt = K.liste; window.__listeAlt = alt; window.__artikelAus = null;
    K.liste = function (t, o) {
      if (t !== 'artikel') return alt.call(K, t, o);
      return new Promise(res => { window.__artikelAus = () => res(alt.call(K, t, o)); });   // Daten erst auf Freigabe
    };
  });
  const vorherZeilen = await p.locator('#ang-form tbody tr[data-i]').count();
  await p.click('[data-pe=katalog]');
  await p.waitForSelector('dialog[open] [data-kat-filter]', { timeout: 5000 });
  ok(await p.evaluate(() => !!window.__artikelAus && !document.querySelector('.kat-wahl label') && !!document.querySelector('[data-kat-laden]')), 'C2b: Dialog mit Ladehinweis ist sichtbar, bevor die Artikeldaten geliefert wurden');
  await appSchuss(p, 'C2-katalog-ladehinweis');
  ok(await p.evaluate(() => document.querySelector('[data-pe=katalog]').disabled === true), 'C2b: „Aus Katalog“ ist gesperrt, solange der Dialog offen ist');
  await p.evaluate(() => { window.__artikelAus(); });
  await p.waitForSelector('.kat-wahl label', { timeout: 8000 });
  await appSchuss(p, 'C2-katalog-positionen');
  ok(await p.locator('.kat-wahl label').count() > 0, 'C2b: Nach dem Laden stehen die Positionen im Dialog');
  await p.locator('.kat-wahl label').first().click();
  await p.click('dialog[open] footer button[value=ok]'); await warte(700);
  ok(await p.locator('#ang-form tbody tr[data-i]').count() > vorherZeilen, 'C2b: Gewählte Position landet im Angebot');
  ok(await p.evaluate(() => document.querySelector('[data-pe=katalog]').disabled === false), 'C2b: Nach dem Schließen ist der Knopf wieder frei');

  // C2c: Dialog vor dem Laden schließen – sauber abbrechen, kein hängender Dialog, kein Fehler
  await p.evaluate(() => { window.__artikelAus = null; });
  await p.click('[data-pe=katalog]');
  await p.waitForSelector('dialog[open] [data-kat-filter]', { timeout: 5000 });
  await p.click('dialog[open] footer button[value=""]'); await warte(300);
  await p.evaluate(() => { if (window.__artikelAus) window.__artikelAus(); }); await warte(400);
  ok(await p.locator('dialog[open]').count() === 0, 'C2c: Schließen vor dem Laden lässt keinen Dialog offen');
  ok(!(await p.evaluate(() => (document.getElementById('toasts') || {}).innerText || '')).includes('ließ sich nicht laden'), 'C2c: Kein Ladefehler nach dem frühen Schließen');
  await p.evaluate(() => { if (window.__listeAlt) K.liste = window.__listeAlt; });

  // C2d: Ladefehler – verständlicher Hinweis im Dialog, danach ist der Knopf wieder frei
  await p.evaluate(() => {
    const alt = K.liste; window.__listeAlt = alt;
    K.liste = function (t, o) { return t === 'artikel' ? Promise.reject(new Error('Testfehler')) : alt.call(K, t, o); };
  });
  await p.click('[data-pe=katalog]');
  await p.waitForSelector('dialog[open] .kat-wahl .warn-box', { timeout: 5000 });
  ok(await p.evaluate(() => (document.querySelector('.kat-wahl .warn-box') || {}).textContent.includes('ließ sich nicht laden')), 'C2d: Ladefehler wird im Dialog verständlich gemeldet');
  await p.click('dialog[open] footer button[value=""]'); await warte(300);
  await p.evaluate(() => { if (window.__listeAlt) K.liste = window.__listeAlt; });
  ok(await p.evaluate(() => document.querySelector('[data-pe=katalog]').disabled === false), 'C2d: Nach dem Ladefehler ist der Knopf wieder frei');

  // C2e: Jeder Schließweg gibt „Aus Katalog“ wieder frei – Abbrechen, X, Escape, Tipp außerhalb
  const schliesswege = async (schliessen) => {
    await p.click('[data-pe=katalog]');
    await p.waitForSelector('dialog[open] [data-kat-filter]', { timeout: 5000 });
    ok(await p.evaluate(() => document.querySelector('[data-pe=katalog]').disabled === true), 'C2e: Während des Dialogs ist „Aus Katalog“ gesperrt');
    await schliessen();
    await p.waitForSelector('dialog[open]', { timeout: 3000, state: 'detached' }).catch(() => {});
    // Das „close“-Ereignis des Dialogs kommt erst nach dem Entfernen von [open]; auf die Freigabe warten statt sofort zu prüfen
    await p.waitForFunction(() => document.querySelector('[data-pe=katalog]').disabled === false, null, { timeout: 3000 }).catch(() => {});
    ok(await p.evaluate(() => document.querySelector('[data-pe=katalog]').disabled === false), 'C2e: Nach dem Schließen ist „Aus Katalog“ wieder frei');
  };
  await schliesswege(() => p.click('dialog[open] footer button[value=""]'));
  await schliesswege(() => p.click('dialog[open] header button.x'));
  await schliesswege(() => p.keyboard.press('Escape'));
  await schliesswege(() => p.mouse.click(5, 5));

  // C3: Drei Angebotsvorlagen je Gewerk, mit einem Tipp übernehmen
  await geh('katalog');
  await p.click('[data-a=startpaket]'); await warte(600);
  await p.click('dialog[open] footer button[value=ok]'); await warte(1200);
  const vorlagen = await p.evaluate(async () => (await K.liste('vorlagen')).map(v => v.titel));
  ok(vorlagen.length === 3 && vorlagen.every(t => /^Elektro: /.test(t)), 'C3: Drei Angebotsvorlagen für das Gewerk (' + vorlagen.join(', ') + ')');
  await geh('angebote/' + entwurf.id);
  ok(await p.locator('[data-a=vorlageSchnell]').count() === 3, 'C3: Drei Vorlagen stehen mit einem Tipp im Angebot');
  const vorher = await p.evaluate(() => K._angebot.positionen.filter(x => x.typ === 'pos' && String(x.text).trim()).length);
  await p.click('[data-a=vorlageSchnell]'); await warte(900);
  const nachher = await p.evaluate(async (id) => (await KDB.eins('angebote', id)).positionen.filter(x => x.typ === 'pos' && String(x.text).trim()).length, entwurf.id);
  ok(nachher > vorher, 'C3: Ein Tipp übernimmt die Vorlage (' + vorher + ' → ' + nachher + ' Positionen)');

  // C3b: Auch „Aus Vorlage“ wird nach dem Schließen wieder frei
  await p.click('[data-pe=vorlage]');
  await p.waitForSelector('dialog[open] [name=v]', { timeout: 5000 });
  ok(await p.evaluate(() => document.querySelector('[data-pe=vorlage]').disabled === true), 'C3b: „Aus Vorlage“ ist während des Dialogs gesperrt');
  await p.click('dialog[open] footer button[value=""]'); await warte(300);
  ok(await p.evaluate(() => document.querySelector('[data-pe=vorlage]').disabled === false), 'C3b: „Aus Vorlage“ ist nach dem Schließen wieder frei');

  // C4: Abschlag und Schlussrechnung aus dem Auftrag mit einem Tipp
  await p.evaluate(async (kid) => {
    K.ctx.betrieb = await KDB.aendern('betriebe', K.bid(), { strasse: 'Werkstr. 1', plz: '91054', ort: 'Erlangen', steuernummer: '216/000/00000', iban: 'DE02120300000000202051' });   // auch die geladenen Betriebsdaten aktualisieren
    await KDB.aendern('kunden', kid, { strasse: 'Gartenweg 3', plz: '91054', ort: 'Erlangen' });
  }, ids.kunde);
  const auftrag = await p.evaluate(async (kid) => K.neu('auftraege', { nr: await K.nr('AU'), kunde_id: kid, titel: 'Steckdosen Küche', wert_netto: 1000, status: 'in_arbeit', start: U.isoTag() }), ids.kunde);
  await geh('auftraege/' + auftrag.id + '/rechnungen');
  await p.click('[data-a=rechnungAusAuftrag][data-art=abschlag]'); await warte(900);
  const abschlag = await p.evaluate(async (aid) => (await K.liste('rechnungen', { wo: { auftrag_id: aid } })).filter(x => x.art === 'abschlag')[0], auftrag.id);
  ok(!!abschlag && abschlag.netto === 300, 'C4: Ein Tipp legt den Abschlag über 30 % an (' + (abschlag && abschlag.netto) + ' €)');
  await p.click('[data-a=rechnungStellen]'); await warte(700); await p.click('dialog[open] footer button[value=ok]'); await warte(900);
  if (await p.locator('dialog[open]').count()) { await p.click('dialog[open] footer button[value=""]'); await warte(300); }
  await geh('auftraege/' + auftrag.id + '/rechnungen');
  await p.click('[data-a=rechnungAusAuftrag][data-art=schluss]'); await warte(900);
  const schluss = await p.evaluate(async (aid) => (await K.liste('rechnungen', { wo: { auftrag_id: aid } })).filter(x => x.art === 'schluss')[0], auftrag.id);
  ok(!!schluss && schluss.netto === 700 && schluss.positionen.some(p => /Abzüglich geleisteter Abschläge/.test(p.text)) && schluss.positionen.some(p => /Abschlagsrechnung/.test(p.text)), 'C4: Schlussrechnung zieht den Abschlag automatisch ab (' + (schluss && schluss.netto) + ' €)');

  // C5: Zahlungserinnerung als Vorschlag in „Heute entscheiden“
  await p.evaluate(async (kid) => K.neu('rechnungen', Object.assign(K.reStandard(), { nr: 'RE-MAHN-1', kunde_id: kid, status: 'gestellt', datum: U.plusTage(null, -30), faellig: U.plusTage(null, -8), positionen: [{ id: U.uuid(), typ: 'pos', text: 'Steckdose tauschen', menge: 1, einheit: 'Stk.', preis: 100 }], netto: 100, brutto: 119 })), ids.kunde);
  await geh('uebersicht');
  const heuteText = await p.evaluate(() => ((document.getElementById('heute') || {}).innerText || '').replace(/\s+/g, ' '));
  ok(/Zahlungserinnerung senden/.test(heuteText) && /RE-MAHN-1/.test(heuteText) && /8 Tage überfällig/.test(heuteText), 'C5: Zahlungserinnerung steht als Vorschlag in „Heute entscheiden“');
  await p.locator('#heute [data-a=mahnen]').first().click(); await warte(800);
  // Der vorbereitete Text steht im Textfeld (value), nicht im sichtbaren Fließtext des Dialogs
  const erinnerung = await p.evaluate(() => { const d = document.querySelector('dialog[open]'); return d ? d.innerText + ' ' + [...d.querySelectorAll('textarea')].map(t => t.value).join(' ') : ''; });
  ok(/1\. Zahlungserinnerung/.test(erinnerung) && /RE-MAHN-1/.test(erinnerung), 'C5: Text ist fertig vorbereitet, ein Tipp sendet');
  await p.click('dialog[open] footer button[value=""]'); await warte(300);

  // C6: Beleg per Foto – die Texterkennung schlägt Lieferant, Datum und Betrag vor
  const erkannt = await p.evaluate(() => K.belegErkennen('Baumarkt Muster GmbH\nRechnung Nr. 4711\nDatum 14.11.2026\nGesamtbetrag 119,90 EUR\n19 % USt'));
  ok(erkannt.lieferant === 'Baumarkt Muster GmbH' && erkannt.datum === '2026-11-14' && erkannt.brutto === 119.9, 'C6: Texterkennung schlägt Lieferant, Datum und Betrag vor (' + JSON.stringify(erkannt) + ')');
  await geh('belege');
  ok(await p.locator('[data-a=belegFoto]').count() >= 1, 'C6: Beleg per Foto ist auf der Belegseite erreichbar');

  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 3)));
  await b.close(); console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN'); process.exit(fehler.length ? 1 : 0);
})();
