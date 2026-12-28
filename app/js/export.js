/* Kundario – Alles exportieren mit einem Tipp (V1).
   „Ihre Daten gehören Ihnen – jederzeit mitnehmen.“
   Ein ZIP mit allen Tabellen (JSON), jeder gestellten Rechnung als PDF (ZUGFeRD)
   und als XML (EN 16931). Ohne fremden Dienst, alles auf diesem Gerät. */
(function () {
  "use strict";
  var V = K.views, h = U.h, DB = window.KDB;
  var TABELLEN = ["kunden", "anfragen", "angebote", "auftraege", "termine", "aufgaben", "berichte", "maengel", "kolonnen", "kolonnen_mitglieder", "rechnungen", "zahlungen", "material", "aufmasse", "dokumente", "verlauf", "aenderungsprotokoll", "ablauf_laeufe", "nachrichten", "uebergaben", "artikel", "vorlagen", "zeiten", "wartungen", "protokolle", "lager", "lager_bewegungen", "ausgaben", "kontostaende", "belege", "kasse", "fristen", "frist_nachweise", "objekte", "anlagen", "mieter_meldungen", "baustellen_chat", "einladungen", "mitglieder"];

  /* CSV je Tabelle für Excel/LibreOffice (deutsch: Semikolon + BOM).
     Verschachtelte Werte stehen als JSON in der Zelle, die JSON-Datei
     bleibt die vollständige Fassung. Formeln aus Kundentexten werden
     entschärft, damit eine Zelle nicht als Formel startet. */
  function csvZelle(w) {
    if (w == null) return "";
    var t = typeof w === "object" ? JSON.stringify(w) : String(w);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[";\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function csv(zeilen) {
    var spalten = [];
    (zeilen || []).forEach(function (z) { Object.keys(z || {}).forEach(function (k) { if (spalten.indexOf(k) < 0) spalten.push(k); }); });
    var aus = [spalten.map(csvZelle).join(";")];
    (zeilen || []).forEach(function (z) { aus.push(spalten.map(function (k) { return csvZelle(z ? z[k] : null); }).join(";")); });
    return "\ufeff" + aus.join("\r\n") + "\r\n";
  }
  K.exportCsv = csv;

  /* ---------- ZIP ohne fremde Bibliothek (nur speichern, keine Kompression) ---------- */
  var CRC = (function () {
    var t = new Int32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
    return t;
  })();
  function crc32(b) { var c = -1; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function bytes(text) { return new TextEncoder().encode(text); }
  function zip(dateien) {
    var teile = [], mitte = [], pos = 0;
    dateien.forEach(function (d) {
      var name = bytes(d.name), daten = d.daten, summe = crc32(daten);
      var kopf = new Uint8Array(30 + name.length), v = new DataView(kopf.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
      v.setUint16(10, 0, true); v.setUint16(12, 0x21, true);
      v.setUint32(14, summe, true); v.setUint32(18, daten.length, true); v.setUint32(22, daten.length, true);
      v.setUint16(26, name.length, true); v.setUint16(28, 0, true);
      kopf.set(name, 30);
      teile.push(kopf, daten);
      var eintrag = new Uint8Array(46 + name.length), w = new DataView(eintrag.buffer);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true);
      w.setUint16(10, 0, true); w.setUint16(12, 0, true); w.setUint16(14, 0x21, true);
      w.setUint32(16, summe, true); w.setUint32(20, daten.length, true); w.setUint32(24, daten.length, true);
      w.setUint16(28, name.length, true); w.setUint32(42, pos, true);
      eintrag.set(name, 46);
      mitte.push(eintrag);
      pos += kopf.length + daten.length;
    });
    var groesse = mitte.reduce(function (s, e) { return s + e.length; }, 0), ende = new Uint8Array(22), e = new DataView(ende.buffer);
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true);
    e.setUint32(12, groesse, true); e.setUint32(16, pos, true);
    var alle = teile.concat(mitte, [ende]), lang = alle.reduce(function (s, x) { return s + x.length; }, 0), aus = new Uint8Array(lang), i = 0;
    alle.forEach(function (x) { aus.set(x, i); i += x.length; });
    return aus;
  }
  K.zip = zip;

  /* ---------- Inhalt des Exports ---------- */
  K.exportBauen = async function (mitPdf) {
    var dateien = [], b = (await DB.eins("betriebe", K.bid()).catch(function () { return null; })) || K.ctx.betrieb || {};   // frisch laden: K.liste filtert nach betrieb_id, die es bei „betriebe“ nicht gibt
    dateien.push({ name: "LESEN.txt", daten: bytes("Kundario – Ihre Daten gehören Ihnen, jederzeit mitnehmen.\n\n" +
      "Betrieb: " + (b.name || "") + "\nStand: " + U.datumZeit(new Date()) + "\n\n" +
      "In diesem ZIP:\n" +
      "- daten/*.json: alle Tabellen (Kunden, Anfragen, Angebote, Aufträge, Zeiten, Mängel, Kolonnen, Abläufe …)\n" +
      "- daten/*.csv: dieselben Tabellen für Excel/LibreOffice (Semikolon, UTF-8)\n" +
      "- manifest.json: welche Tabelle mit wie vielen Zeilen enthalten ist\n" +
      "- rechnungen/*.xml: jede gestellte Rechnung als E-Rechnung (EN 16931, CII)\n" +
      "- rechnungen/*.pdf: jede gestellte Rechnung als PDF mit eingebetteten Daten (ZUGFeRD)\n\n" +
      "Die Dateien lassen sich mit jedem Tabellenprogramm und jedem Rechnungsprogramm öffnen.\n" +
      "Ehrlich dazu: Foto- und Dokumentdateien selbst sind nicht im ZIP.\n" +
      "Ihre Einträge mit Dateinamen und Pfaden stehen in daten/dokumente.json\n" +
      "und daten/frist_nachweise.json.\n\n" +
      "Bewahren Sie Rechnungen selbst auf (in der Regel 8–10 Jahre).\n") });
    var daten = { betrieb: b, exportiert: new Date().toISOString(), tabellen: {}, zeilen: {}, fehler: [] };
    for (var i = 0; i < TABELLEN.length; i++) {
      var t = TABELLEN[i], l;
      try { l = await K.liste(t); }
      catch (e) {
        /* Ehrlich statt leer: Die Tabelle fehlt im Export und wird benannt –
           eine leere Datei würde wie „keine Daten“ aussehen. */
        daten.fehler.push(t + ": " + ((e && e.message) || e));
        dateien.push({ name: "daten/" + t + ".FEHLER.txt", daten: bytes("Diese Tabelle konnte nicht exportiert werden: " + ((e && e.message) || e) + "\nSie fehlt in diesem Export – bitte Export erneut versuchen.") });
        continue;
      }
      daten.tabellen[t] = l; daten.zeilen[t] = (l || []).length;
      dateien.push({ name: "daten/" + t + ".json", daten: bytes(JSON.stringify(l, null, 2)) });
      dateien.push({ name: "daten/" + t + ".csv", daten: bytes(csv(l)) });
    }
    if (daten.fehler.length) dateien.push({ name: "FEHLER.txt", daten: bytes("Nicht alle Daten konnten exportiert werden:\n" + daten.fehler.join("\n") + "\nBitte den Export erneut versuchen. Fehlt eine Tabelle weiterhin, melden Sie sich bei Kundario.") });
    dateien.push({ name: "daten/alles.json", daten: bytes(JSON.stringify(daten, null, 2)) });
    var re = (daten.tabellen.rechnungen || []).filter(function (r) { return r.status !== "entwurf" && r.status !== "storniert"; });
    var km = {}; (daten.tabellen.kunden || []).forEach(function (k) { km[k.id] = k; });
    for (var j = 0; j < re.length; j++) {
      var r = re[j], name = String(r.nr || ("rechnung-" + j)).replace(/[^\w.\-]+/g, "_"), k = r.kunde_id ? km[r.kunde_id] : {};
      try { dateien.push({ name: "rechnungen/" + name + ".xml", daten: bytes(K.zugferdXml(r, k, b)) }); } catch (e) { dateien.push({ name: "rechnungen/" + name + ".xml.fehler.txt", daten: bytes("E-Rechnung nicht erzeugt: " + (e && e.message || e)) }); }
      if (mitPdf === false || !K.zugferdPdf) continue;
      try { dateien.push({ name: "rechnungen/" + name + ".pdf", daten: new Uint8Array(await K.zugferdPdf(r, k, b)) }); }
      catch (e) { dateien.push({ name: "rechnungen/" + name + ".pdf.fehler.txt", daten: bytes("PDF nicht erzeugt: " + (e && e.message || e)) }); }
    }
    dateien.push({ name: "manifest.json", daten: bytes(JSON.stringify({
      betrieb: b.name || "", exportiert: daten.exportiert, tabellen: daten.zeilen,
      fehler: daten.fehler, rechnungen: re.length,
      nichtEnthalten: "Foto- und Dokumentdateien selbst; Einträge und Pfade stehen in daten/dokumente.json und daten/frist_nachweise.json.",
      dateien: dateien.map(function (d) { return d.name; }).concat(["manifest.json"])
    }, null, 2)) });
    return dateien;
  };

  var exportLaeuft = false;
  K.aktion.export = async function (el) {
    if (exportLaeuft) { U.toast("Der Export läuft schon – bitte kurz warten."); return; }
    exportLaeuft = true; if (el) el.disabled = true;
    try {
      U.toast("Ihr Export wird zusammengestellt …");
      var dateien = await K.exportBauen(true);
      var daten = zip(dateien), url = URL.createObjectURL(new Blob([daten], { type: "application/zip" })), a = document.createElement("a");
      var jetzt = new Date(), stempel = U.isoTag() + "-" + ("0" + jetzt.getHours()).slice(-2) + ("0" + jetzt.getMinutes()).slice(-2) + ("0" + jetzt.getSeconds()).slice(-2);
      a.href = url; a.download = "kundario-export-" + stempel + ".zip"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      var mitFehler = dateien.some(function (d) { return d.name === "FEHLER.txt"; });
      U.toast(mitFehler ? "Export heruntergeladen, aber nicht vollständig: Eine FEHLER.txt im ZIP nennt die fehlenden Tabellen." : "Fertig: " + dateien.length + " Dateien in einem ZIP. Ihre Daten gehören Ihnen.", mitFehler ? "fehler" : "");
    } finally { exportLaeuft = false; if (el) el.disabled = false; }
  };

  // Hinweis auf der Daten-Karte: derselbe Satz wie im Export
  if (V.einstellungen) {
    var alt = V.einstellungen.danach;
    V.einstellungen.danach = async function (id, extra) {
      if (alt) await alt(id, extra);
      if (id !== "betrieb") return;
      var karte = null;
      Array.prototype.forEach.call(document.querySelectorAll("#inhalt .karte h2"), function (x) { var t = x.textContent.trim(); if (t === "Daten") karte = x.closest(".karte"); });
      if (!karte || karte.querySelector(".export-satz")) return;
      var knoepfe = karte.querySelector(".btn-outline[data-a=export]") || karte.querySelector("[data-a=export]");
      if (!knoepfe) return;
      knoepfe.insertAdjacentHTML("afterend", '<p class="still export-satz"><b>Ihre Daten gehören Ihnen – jederzeit mitnehmen.</b> Ein Tipp: ZIP mit allen Tabellen als CSV und JSON, jeder Rechnung als PDF und als E-Rechnung (XML). Foto-/Dokumentdateien selbst sind noch nicht im ZIP.</p>');
    };
  }
})();
