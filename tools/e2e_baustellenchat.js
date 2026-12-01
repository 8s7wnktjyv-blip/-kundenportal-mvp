// Ende-zu-Ende-Test: Auftrag-Chat im Testmodus, ohne echte Personen- oder Auftragsdaten.
const { chromium } = require('playwright');
const BASIS = process.env.BASIS || 'http://localhost:8765/app/';
(async () => {
  const b = await chromium.launch(), failures = [], ok = (condition, text) => { console.log((condition ? 'OK  ' : 'FEHLER ') + text); if (!condition) failures.push(text); };
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } }), p = await ctx.newPage(), js = [];
  p.on('pageerror', e => js.push(e.message)); p.on('console', m => { if (m.type() === 'error') js.push(m.text()); });
  const wait = (ms = 400) => p.waitForTimeout(ms), go = async (view) => { await p.goto(BASIS + '?testmodus#/' + view); await wait(700); };

  await p.goto(BASIS + '?testmodus#registrieren'); await p.evaluate(() => localStorage.clear()); await p.goto(BASIS + '?testmodus#registrieren'); await wait(600);
  await p.fill('input[name=name]', 'Test Team'); await p.fill('input[name=email]', 'chat@test.invalid'); await p.fill('input[name=pw]', 'synthetic-test-123'); await p.check('input[name=agb]'); await p.click('form[data-auth] button[type=submit]'); await wait(500);
  await p.fill('input[name=name]', 'Synthetischer Testbetrieb'); await p.selectOption('select[name=gewerk]', { index: 1 }); await p.click('form[data-auth] button[type=submit]'); await wait(2000);

  const auftragId = await p.evaluate(async () => (await K.neu('auftraege', { nr: 'AU-CHAT-TEST', titel: 'Synthetischer Testauftrag' })).id);
  await go('auftraege/' + auftragId + '/chat');
  ok((await p.locator('.tabs').innerText()).includes('Chat'), 'Auftrag bietet einen eigenen Chat-Reiter');
  ok((await p.locator('.chat-nachrichten').innerText()).includes('Noch keine Nachrichten'), 'Leerer Chat zeigt einen verständlichen Hinweis');
  const text = 'Synthetischer Hinweis: Material steht am Eingang. <b>Dies bleibt Klartext</b>';
  await p.fill('[data-f=baustellenChatNeu] textarea[name=text]', text); await p.click('[data-f=baustellenChatNeu] button[type=submit]'); await wait(700);
  ok((await p.locator('.chat-nachrichten').innerText()).includes(text), 'Teammitglied kann eine Nachricht senden und im Chat sehen');
  const msg = await p.evaluate(async () => (await K.liste('baustellen_chat'))[0]);
  ok(msg && msg.user_id === (await p.evaluate(() => K.ctx.user.id)) && msg.auftrag_id === auftragId && msg.created_at, 'Nachricht speichert Auftrag, Absender und Zeitstempel');
  ok(await p.locator('.chat-text b').count() === 0 && (await p.locator('.chat-text').innerText()).includes('<b>Dies bleibt Klartext</b>'), 'Nachrichtentext wird sicher als Klartext ausgegeben');
  ok(await p.evaluate(async id => { try { await KDB.aendern('baustellen_chat', id, { text: 'geändert' }); return false; } catch (e) { return /unveränderlich/.test(e.message); } }, msg.id), 'Nachricht kann auch im Testmodus nicht geändert werden');
  ok(await p.evaluate(async id => { try { await KDB.loeschen('baustellen_chat', id); return false; } catch (e) { return /unveränderlich/.test(e.message); } }, msg.id), 'Nachricht kann auch im Testmodus nicht gelöscht werden');
  await p.click('[data-a=chatAktualisieren]'); await wait(500);
  ok((await p.locator('.chat-nachrichten').innerText()).includes(text), 'Neu laden behält den vollständigen Chatverlauf');
  ok(js.length === 0, 'Keine JavaScript-Fehler ' + JSON.stringify(js.slice(0, 5)));
  await b.close(); console.log(failures.length ? `\n${failures.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN'); process.exit(failures.length ? 1 : 0);
})();
