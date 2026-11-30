/* Kundario – sichere Datenübernahme aus CSV-Exporten mit Vorschau und Fehlerliste */
(function () {
  "use strict";
  var DB = window.KDB, h = U.h;
  var FORMATE = [["csv", "CSV (allgemein)"], ["hero", "HERO-Export (CSV)"], ["plancraft", "plancraft-Export (CSV)"], ["lexware", "Lexware-Export (CSV)"]];
  var norm = function (s) { return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, ""); };
  function spalte(kopf, namen) {
    var n = namen.map(norm), i = kopf.findIndex(function (x) { return n.indexOf(norm(x)) > -1; });
    if (i > -1) return i;
    return kopf.findIndex(function (x) { var z = norm(x); return n.some(function (y) { return y.length >= 5 && z.indexOf(y) > -1; }); });
  }
  function zelle(z, i) { return i > -1 ? String(z[i] == null ? "" : z[i]).trim() : ""; }
  function geld(s) {
    s = String(s == null ? "" : s).trim().replace(/[\s€$£%]/g, "").replace(/EUR|USD/gi, "").replace(/[()]/g, function (x) { return x === "(" ? "-" : ""; });
    if (!s) return null;
    var c = s.lastIndexOf(","), p = s.lastIndexOf(".");
    if (c > -1 && p > -1) s = c > p ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (c > -1) s = /,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (p > -1 && !/\.\d{1,2}$/.test(s)) s = s.replace(/\./g, "");
    var n = Number(s); return isFinite(n) ? Math.round(n * 100) / 100 : null;
  }
  function datum(s) {
    s = String(s || "").trim(); if (!s) return null;
    var m = /^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/.exec(s), out;
    if (m) out = (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
    else { m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); out = m ? m[0] : null; }
    if (!out) return null;
    var d = new Date(out + "T12:00:00Z"); return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === out ? out : null;
  }
  function boolStatus(s) { return norm(s); }
  function vorschauZeile(z, titel, betrag) {
    return "<tr><td>" + h(z) + "</td><td>" + h(titel || "") + "</td><td class=\"r\">" + h(betrag || "") + "</td></tr>";
  }
  function vorschauHtml(art, format, datei, gueltig, fehler) {
    var name = { kunden: "Kunden", artikel: "Artikel", angebote: "Angebote", rechnungen: "Rechnungen" }[art];
    var kopf = "<p><b>" + gueltig.length + " " + name + " importierbar</b> · " + fehler.length + " Zeilen mit Fehlern oder Dubletten · Quelle: " + h(format) + " · Datei: " + h(datei) + "</p>";
    var tab = gueltig.length ? '<div class="tabelle"><table><thead><tr><th>Zeile</th><th>Eintrag</th><th class="r">Betrag</th></tr></thead><tbody>' + gueltig.slice(0, 20).map(function (x) { return vorschauZeile(x.zeile, x.titel, x.betrag); }).join("") + "</tbody></table></div>" + (gueltig.length > 20 ? '<p class="still">Vorschau: erste 20 von ' + gueltig.length + " gültigen Zeilen.</p>" : "") : "<p>Es gibt keine importierbaren Zeilen.</p>";
    var err = fehler.length ? '<details open><summary>Fehlerliste (' + fehler.length + ")</summary><ul class=\"liste\">" + fehler.map(function (x) { return "<li>Zeile " + x.zeile + ": " + h(x.text) + "</li>"; }).join("") + "</ul></details>" : "<p class=\"still\">Keine Fehler gefunden.</p>";
    return kopf + tab + err + '<p class="still">Importiert werden alle als gültig ausgewiesenen Zeilen. Die Datei wird ausschließlich in diesem Browser gelesen.</p>';
  }
  function duplikatKunde(k, alt) {
    return alt.some(function (a) { return (k.email && a.email && String(a.email).trim().toLowerCase() === k.email) || (norm(a.name) === norm(k.name) && norm(a.ort) === norm(k.ort)); });
  }
  function analysiereKunden(csv, alt, quelle) {
    var sp = function (a) { return spalte(csv.kopf, a); }, firma = sp(["firmenname", "firma", "unternehmen", "organisation", "company", "name1"]), vor = sp(["vorname", "firstname", "givenname"]), nach = sp(["nachname", "surname", "lastname", "name2"]), name = sp(["kundenname", "name", "kunde", "customer", "displayname"]);
    if (nach < 0 && vor > -1 && name > -1) { nach = name; name = -1; }
    if (name < 0 && firma < 0 && nach < 0) throw new Error("Spalte „Name“, „Firma“ oder „Nachname“ nicht gefunden.");
    var is = sp(["straße", "strasse", "adresse", "street", "address"]), ip = sp(["plz", "postleitzahl", "zip", "postalcode"]), io = sp(["ort", "stadt", "city", "town"]), it = sp(["telefon", "tel", "phone", "mobil", "handy"]), ie = sp(["e-mail", "email", "mail"]), ino = sp(["notiz", "bemerkung", "note"]), iu = sp(["ust-idnr", "ust-id", "ustid", "vatid", "vatnumber"]), ik = sp(["kundennummer", "kunden-nr", "kundennr", "customernumber", "customerid"]);
    var valid = [], fehler = [], gesehen = alt.slice();
    csv.zeilen.forEach(function (z, i) {
      var nr = i + 2, fir = zelle(z, firma), person = [zelle(z, vor), zelle(z, nach)].filter(Boolean).join(" "), nm = (fir || person || zelle(z, name)).trim();
      if (!nm) { fehler.push({ zeile: nr, text: "Name fehlt." }); return; }
      var email = zelle(z, ie).toLowerCase(); if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { fehler.push({ zeile: nr, text: "E-Mail-Adresse ist ungültig." }); return; }
      var k = { name: nm.slice(0, 200), art: fir ? "firma" : "privat", strasse: zelle(z, is) || null, plz: zelle(z, ip) || null, ort: zelle(z, io) || null, telefon: zelle(z, it) || null, email: email || null, quelle: "Import " + quelle,
        ansprechpartner: fir ? person || null : null, ust_id: zelle(z, iu) || null, notiz: [zelle(z, ino), zelle(z, ik) ? "Kundennr. alt: " + zelle(z, ik) : "", fir && person ? "Ansprechpartner: " + person : "", "Import " + quelle].filter(Boolean).join(" · ") || null };
      if (duplikatKunde(k, gesehen)) { fehler.push({ zeile: nr, text: "Dublette (gleiche E-Mail oder gleicher Name und Ort), nicht übernommen." }); return; }
      gesehen.push(k); valid.push({ zeile: nr, titel: k.name, betrag: k.ort || "", daten: k });
    });
    return { valid: valid, fehler: fehler };
  }
  function analysiereArtikel(csv, alt, quelle) {
    var sp = function (a) { return spalte(csv.kopf, a); }, nrI = sp(["artikelnr", "artikelnummer", "artikel-nr", "artnr", "sku", "materialnummer", "itemnumber"]), textI = sp(["bezeichnung", "artikelbezeichnung", "artikelname", "name", "text", "description"]), unitI = sp(["einheit", "mengeneinheit", "unit"]), preisI = sp(["verkaufspreis", "vkpreis", "preis", "nettopreis", "preisnetto", "price"]), ekI = sp(["einkaufspreis", "ekpreis", "ek", "cost"]), typI = sp(["art", "typ", "artikelart", "type"]), katI = sp(["kategorie", "warengruppe", "category"]), langI = sp(["beschreibung", "langtext", "description"]);
    if (textI < 0) throw new Error("Spalte „Bezeichnung“ oder „Artikelname“ nicht gefunden.");
    if (preisI < 0 && ekI < 0) throw new Error("Spalte „Preis“ oder „Einkaufspreis“ nicht gefunden.");
    var valid = [], fehler = [], seen = alt.slice();
    csv.zeilen.forEach(function (z, i) {
      var line = i + 2, text = zelle(z, textI), sku = zelle(z, nrI); if (!text) { fehler.push({ zeile: line, text: "Artikelbezeichnung fehlt." }); return; }
      var price = geld(zelle(z, preisI)), ek = geld(zelle(z, ekI)); if (price == null && ek == null) { fehler.push({ zeile: line, text: "Verkaufs- und Einkaufspreis fehlen oder sind ungültig." }); return; }
      var dupe = seen.some(function (a) { return sku && a.nr && norm(a.nr) === norm(sku) || !sku && norm(a.text) === norm(text); });
      if (dupe) { fehler.push({ zeile: line, text: "Artikelnummer oder Bezeichnung ist bereits vorhanden, nicht übernommen." }); return; }
      var t = norm(zelle(z, typI)), typ = /material|ware|artikel/.test(t) ? "material" : /lohn|arbeit|std/.test(t) ? "lohn" : /text|baustein/.test(t) ? "text" : "leistung";
      var p = price == null ? ek : price, o = { typ: typ, nr: sku || null, text: text.slice(0, 300), langtext: zelle(z, langI) || null, einheit: zelle(z, unitI) || "Stk.", ek: ek, preis: p, kategorie: zelle(z, katI) || null, aktiv: true };
      seen.push(o); valid.push({ zeile: line, titel: o.text, betrag: U.eur(p), daten: o });
    });
    return { valid: valid, fehler: fehler };
  }
  function analysiereVorgaenge(csv, alt, kunden, art, quelle) {
    var sp = function (a) { return spalte(csv.kopf, a); }, nrI = sp(art === "angebote" ? ["angebotsnummer", "angebotnummer", "angebotnr", "angebot-nr", "quote number", "documentnumber", "nummer", "nr"] : ["rechnungsnummer", "rechnungnummer", "rechnungnr", "rechnung-nr", "invoice number", "documentnumber", "nummer", "nr"]),
      kundeI = sp(["kundenname", "kunde", "firma", "customer", "customername", "debitor"]), mailI = sp(["kundenmail", "kundenemail", "email", "e-mail", "customeremail"]), titelI = sp(art === "angebote" ? ["titel", "betreff", "projekt", "beschreibung", "subject", "title"] : ["leistungsbeschreibung", "betreff", "titel", "beschreibung", "subject", "title"]),
      datumI = sp(["rechnungsdatum", "angebotsdatum", "belegdatum", "datum", "date", "issuedate"]), faelligI = sp(art === "angebote" ? ["gueltigbis", "gültigbis", "ablaufdatum", "gueltigbisdatum", "validuntil"] : ["fällig am", "fällig", "fälligkeitsdatum", "faellig", "faelligkeitsdatum", "zahlbarbis", "duedate", "paymentdue"]),
      nettoI = sp(["netto", "nettosumme", "netto gesamt", "netamount", "subtotal"]), bruttoI = sp(["brutto", "bruttosumme", "brutto gesamt", "gesamtbetrag", "rechnungsbetrag", "betrag", "total", "grossamount"]), ustI = sp(["mwst", "ustsatz", "steuersatz", "vatrate", "taxrate"]), steuerfallI = sp(["steuerfall", "steuerart", "taxcategory", "vatcategory"]), statusI = sp(["status", "zahlstatus", "belegstatus"]), leistungI = sp(["leistungszeitraum", "leistungsdatum", "serviceperiod"]);
    if (nrI < 0) throw new Error("Spalte für Angebots- oder Rechnungsnummer nicht gefunden.");
    if (kundeI < 0 && mailI < 0) throw new Error("Spalte für Kundenname oder Kunden-E-Mail nicht gefunden.");
    var valid = [], fehler = [], seen = alt.map(function (x) { return norm(x.nr); });
    csv.zeilen.forEach(function (z, i) {
      var line = i + 2, nr = zelle(z, nrI), kn = zelle(z, kundeI), em = zelle(z, mailI).toLowerCase(), name = zelle(z, titelI) || (art === "angebote" ? "Übernommenes Angebot " : "Übernommene Rechnung ") + nr;
      if (!nr) { fehler.push({ zeile: line, text: "Vorgangsnummer fehlt." }); return; }
      var state = boolStatus(zelle(z, statusI));
      if (art === "angebote" && (/angenommen|accepted|rejected|abgelehnt|storniert|cancelled|abgelaufen|expired/.test(state) || state === "paid")) { fehler.push({ zeile: line, text: "Nur offene Angebote werden übernommen; Status „" + zelle(z, statusI) + "“ ist abgeschlossen." }); return; }
      if (art === "angebote" && state && !/entwurf|draft|gesendet|sent|versendet|offen|open|pending|inbearbeitung|aktiv/.test(state)) { fehler.push({ zeile: line, text: "Angebotsstatus „" + zelle(z, statusI) + "“ ist unbekannt und wird nicht als offen geraten." }); return; }
      if (art === "rechnungen" && /teilbezahlt|teilzahlung|partial|partially/.test(state)) { fehler.push({ zeile: line, text: "Teilzahlungen werden hier nicht übernommen. Bitte zuerst Zahlungshistorie und offenen Saldo abstimmen." }); return; }
      if (art === "rechnungen" && (state === "bezahlt" || state === "paid" || state === "fullypaid" || /storniert|cancelled|gutschrift|credit/.test(state))) { fehler.push({ zeile: line, text: "Nur offene Rechnungen werden übernommen; Status „" + zelle(z, statusI) + "“ ist abgeschlossen." }); return; }
      if (art === "rechnungen" && state && !/offen|open|unbezahlt|unpaid|ueberfaellig|overdue|outstanding|faellig|due/.test(state)) { fehler.push({ zeile: line, text: "Rechnungsstatus „" + zelle(z, statusI) + "“ ist unbekannt und wird nicht als offen geraten." }); return; }
      if (seen.indexOf(norm(nr)) > -1) { fehler.push({ zeile: line, text: "Vorgangsnummer „" + nr + "“ existiert bereits oder steht doppelt in der Datei." }); return; }
      var km = kunden.filter(function (k) { return (em && String(k.email || "").toLowerCase() === em) || (!em && kn && norm(k.name) === norm(kn)); });
      if (km.length !== 1) { fehler.push({ zeile: line, text: km.length ? "Kunde ist nicht eindeutig. Bitte E-Mail-Adresse angeben." : "Kunde „" + (kn || em) + "“ wurde nicht gefunden. Erst Kunden importieren oder zuordnen." }); return; }
      var d = datum(zelle(z, datumI)); if (!d) { fehler.push({ zeile: line, text: "Gültiges Datum fehlt (TT.MM.JJJJ oder JJJJ-MM-TT)." }); return; }
      var tf = boolStatus(zelle(z, steuerfallI)), steuerfall = /13b|reversecharge/.test(tf) ? "13b" : /kleinunternehmer|smallbusiness/.test(tf) ? "kleinunternehmer" : "normal";
      if (tf && steuerfall === "normal" && !/normal|regelbesteuerung|standard/.test(tf)) { fehler.push({ zeile: line, text: "Steuerfall „" + zelle(z, steuerfallI) + "“ wird nicht erkannt." }); return; }
      var net = geld(zelle(z, nettoI)), gross = geld(zelle(z, bruttoI)), tax = zelle(z, ustI) === "" ? +K.ctx.betrieb.mwst || 0 : geld(zelle(z, ustI));
      if (steuerfall !== "normal") { if (zelle(z, ustI) && tax !== 0) { fehler.push({ zeile: line, text: "§ 13b/Kleinunternehmer müssen mit 0 % Umsatzsteuer exportiert sein." }); return; } tax = 0; }
      if (tax == null || tax < 0 || tax > 100) { fehler.push({ zeile: line, text: "Umsatzsteuersatz ist ungültig." }); return; }
      if (net == null && gross == null) { fehler.push({ zeile: line, text: "Netto- oder Bruttobetrag fehlt oder ist ungültig." }); return; }
      if (net == null) net = tax ? Math.round(gross / (1 + tax / 100) * 100) / 100 : gross;
      if (gross == null) gross = Math.round(net * (1 + tax / 100) * 100) / 100;
      if (Math.abs(gross - Math.round(net * (1 + tax / 100) * 100) / 100) > 0.02) { fehler.push({ zeile: line, text: "Netto, Brutto und Steuersatz passen rechnerisch nicht zusammen." }); return; }
      if (net < 0 || gross < 0) { fehler.push({ zeile: line, text: "Negative Beträge werden nicht als offene Vorgänge importiert." }); return; }
      var pos = [{ id: U.uuid(), typ: "pos", text: name.slice(0, 200), menge: 1, einheit: "pausch.", preis: net }], common = { nr: nr, kunde_id: km[0].id, titel: name.slice(0, 200), positionen: pos, mwst: tax, netto: net, brutto: gross };
      common.steuerfall = steuerfall;
      var obj = art === "angebote" ? Object.assign(common, { status: /entwurf|draft/.test(state) ? "entwurf" : "gesendet", gueltig_bis: datum(zelle(z, faelligI)), gesendet_at: /entwurf|draft/.test(state) ? null : new Date().toISOString(), einleitung: "Aus " + quelle + " übernommen. Bitte vor dem Versand prüfen." }) : Object.assign(common, { art: "rechnung", datum: d, faellig: datum(zelle(z, faelligI)), status: "gestellt", leistungszeitraum: zelle(z, leistungI) || U.datum(d), gestellt_at: new Date().toISOString(), dokument: { absender: Object.assign({}, K.ctx.betrieb), empfaenger: Object.assign({}, km[0]), erstellt_von: "Datenübernahme " + quelle } });
      seen.push(norm(nr)); valid.push({ zeile: line, titel: nr + " · " + km[0].name + " · " + name, betrag: U.eur(gross), daten: obj });
    });
    return { valid: valid, fehler: fehler };
  }
  async function importieren(art) {
    if (art === "kunden" && !K.darf("anfragen")) throw new Error("Für den Kundenimport fehlt die Berechtigung.");
    if (art === "angebote" && !K.darf("angebote")) throw new Error("Für den Angebotsimport fehlt die Berechtigung.");
    if (art === "rechnungen" && !K.darf("rechnungen")) throw new Error("Für den Rechnungsimport fehlt die Berechtigung.");
    var namen = { kunden: "Kunden", artikel: "Artikel", angebote: "offene Angebote", rechnungen: "offene Rechnungen" };
    var r = await U.dialog(namen[art] + " importieren (CSV)", "<p>Unterstützt werden CSV-Exporte aus HERO, plancraft, Lexware und allgemeine CSV-Dateien. Wählen Sie die Quelle; Kundario ordnet die Spalten anhand ihrer Überschriften zu.</p>" + U.feld("quelle", "Quelle", "csv", { optionen: FORMATE }) + '<input type="file" name="datei" accept=".csv,text/csv,text/plain" required>', [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "Vorschau prüfen", primaer: true }]);
    if (!r) return;
    var f = r.dlg.querySelector("input[type=file]").files[0]; if (!f) return;
    var buf = await f.arrayBuffer(), text = new TextDecoder("utf-8").decode(buf); if (/\ufffd/.test(text)) text = new TextDecoder("windows-1252").decode(buf);
    var csv = K.csvLesen(text); if (csv.zeilen.length > 5000) throw new Error("Höchstens 5.000 Datensätze pro Datei. Bitte teilen Sie den Export auf mehrere CSV-Dateien auf.");
    var quelle = FORMATE.filter(function (x) { return x[0] === r.daten.quelle; })[0][1], x = art === "kunden" ? analysiereKunden(csv, await K.liste("kunden"), quelle) : art === "artikel" ? analysiereArtikel(csv, await K.liste("artikel"), quelle) : analysiereVorgaenge(csv, await K.liste(art), await K.liste("kunden"), art, quelle);
    var pr = await U.dialog(namen[art] + " – Vorschau", vorschauHtml(art, quelle, f.name, x.valid, x.fehler), x.valid.length ? [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "Gültige Zeilen importieren", primaer: true }] : [{ wert: "", text: "Schließen" }]);
    if (!pr || !x.valid.length) return;
    if (art === "angebote" || art === "rechnungen") {
      for (var i = 0; i < x.valid.length; i++) await K.neu(art, x.valid[i].daten);
    } else {
      var daten = x.valid.map(function (v) { return Object.assign({ betrieb_id: K.bid() }, v.daten); });
      await DB.viele(art, daten);
    }
    U.toast(x.valid.length + " " + namen[art] + " übernommen" + (x.fehler.length ? "; " + x.fehler.length + " Zeilen ausgelassen." : ".")); K.neuLaden();
  }
  K.aktion.kundenImport = function () { return importieren("kunden"); };
  K.aktion.katImport = function () { return importieren("artikel"); };
  K.aktion.angeboteImport = function () { return importieren("angebote"); };
  K.aktion.rechnungenImport = function () { return importieren("rechnungen"); };
  K.csvImportGeld = geld;
  K.csvImportDatum = datum;
})();
