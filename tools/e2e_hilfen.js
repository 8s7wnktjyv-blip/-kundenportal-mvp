// Gemeinsame Hilfen für die Oberflächen-Tests.
// mehrMenue(p): Seltene Aktionen stehen seit dem Umbau der Kopfzeilen im Menü „Mehr …“
// (details.mehr-aktionen). Ein Mensch tippt erst auf „Mehr …“ und dann auf die Aktion.
// Diese Hilfe macht genau das: Liegt das Klickziel in einem „Mehr …“-Menü, wird das Menü
// vorher geöffnet und dann echt geklickt (Playwright prüft dabei, dass nichts den Knopf
// verdeckt). Baut die Seite sich dazwischen neu auf, wird das Menü erneut geöffnet –
// höchstens fünfmal. Alle anderen Klicks bleiben unverändert.
exports.mehrMenue = (p) => {
  const klick = p.click.bind(p);
  const oeffne = (sel) => p.evaluate((s) => {
    let e = null; try { e = document.querySelector(s); } catch (_) { return false; }
    const d = e && e.closest('details.mehr-aktionen'); if (!d) return false;
    d.open = true; return true;
  }, sel).catch(() => false);
  p.click = async (sel, opt = {}) => {
    if (typeof sel !== 'string' || !(await oeffne(sel))) return klick(sel, opt);
    for (let i = 1; ; i++) {
      try { return await klick(sel, Object.assign({}, opt, { timeout: 4000 })); }
      catch (e) { if (i >= 5) throw e; await p.waitForTimeout(300); await oeffne(sel); }
    }
  };
  return p;
};
