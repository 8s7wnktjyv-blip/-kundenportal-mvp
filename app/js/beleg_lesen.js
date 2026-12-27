/* Kundario – Eingangsrechnung per Foto lesen (K2), ohne Server-KI.
   Erkennt auf dem Gerät Lieferant, Datum, Netto/Brutto, Umsatzsteuer und
   Rechnungsnummer und schlägt den Auftrag vor (Nachkalkulation).
   Der Nutzer prüft jeden Vorschlag im Dialog; nichts wird ungefragt gebucht. */
(function (g) {
  "use strict";
  var rund = function (x) { return Math.round((+x || 0) * 100) / 100; };
  function tag(s) {
    var m = /\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{2,4})\b/.exec(String(s || ""));
    if (m) { var j = +m[3] < 100 ? 2000 + +m[3] : +m[3], d = new Date(j, +m[2] - 1, +m[1]); return isNaN(+d) ? null : tagIso(d); }
    m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(String(s || ""));
    return m ? m[0] : null;
  }
  function tagIso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var BETRAG = /\d{1,3}(?:[.\s]\d{3})*,\d{2}|\d+\.\d{2}|\d+,\d{1,2}/g;

  // Beträge auf der Rechnung, in der Reihenfolge ihres Auftretens
  function betraege(t) { return (t.match(BETRAG) || []).map(function (x) { return rund(String(x).replace(/\s/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")); }).filter(function (x) { return x > 0; }); }

  function labelZahl(t, woerter) {
    var re = new RegExp("(?:" + woerter.join("|") + ")[^0-9]{0,24}(\\d{1,3}(?:[.\\s]\\d{3})*,\\d{2}|\\d+[.,]\\d{2})", "i");
    var m = re.exec(t);
    return m ? rund(String(m[1]).replace(/\s/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")) : null;
  }

  function erkennen(text) {
    var t = String(text || "").replace(/\u00a0/g, " "), e = {};
    var brutto = labelZahl(t, ["gesamt", "gesamtsumme", "rechnungssumme", "endbetrag", "zu zahlen", "zahlbetrag", "brutto", "betrag"]);
    var alle = betraege(t);
    e.brutto = brutto || (alle.length ? Math.max.apply(null, alle) : null);
    var netto = labelZahl(t, ["netto", "warenwert", "summe netto"]);
    var ust = labelZahl(t, ["umsatzsteuer", "mwst", "mehrwertsteuer", "ust\\.?"]);
    var satz = /\b(19|7|0)\s?%/.exec(t);
    e.satz = satz ? +satz[1] : null;
    if (netto == null && e.brutto != null) {
      if (e.satz == null) e.satz = 19;
      netto = rund(e.brutto / (1 + e.satz / 100));
    }
    if (e.satz == null && netto != null && e.brutto != null && netto > 0) e.satz = Math.round((e.brutto / netto - 1) * 100);
    e.netto = netto != null ? rund(netto) : (e.brutto != null ? rund(e.brutto) : null);
    e.ust = ust != null ? rund(ust) : (e.brutto != null && e.netto != null && e.brutto > e.netto ? rund(e.brutto - e.netto) : 0);
    var d = tag(t); if (d) e.datum = d;
    var mNr = /(?:rechnungs?[- ]?(?:nr\.?|nummer)|beleg[- ]?(?:nr\.?|nummer)|rg\.?[- ]?nr\.?|invoice\s*(?:no\.?|number)|rechnungsnummer)\s*[:.]?\s*([A-Za-z0-9][A-Za-z0-9\/._-]{2,})/i.exec(t);
    if (mNr) e.nr = mNr[1].replace(/[.,;:]$/, "");
    var zeilen = t.split(/\r?\n/).map(function (z) { return z.trim(); }).filter(Boolean);
    var STOPP = /^(rechnung|rechnungsnummer|beleg|kassenbon|quittung|datum|betrag|summe|gesamt|netto|brutto|mwst|ust|nr|seite|kundennr|kunden-nr|ust-idnr|steuernr|tel|fax|www|iban|bic|bank|lieferant)\b/i;
    var lief = zeilen.filter(function (z) {
      return z.length >= 3 && z.length <= 60 && /[A-Za-zÄÖÜäöüß]/.test(z) && !STOPP.test(z) &&
        !/\d{1,3}(?:[.\s]\d{3})*,\d{2}|\d+[.,]\d{2}/.test(z) && !/\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}/.test(z);
    })[0] || "";
    if (lief) e.lieferant = lief.replace(/[^A-Za-zÄÖÜäöüß0-9 .,&+/'-]/g, "").replace(/\s{2,}/g, " ").trim().slice(0, 80);
    return e;
  }

  // Auftrag vorschlagen: Rechnungsnummer oder Kundenname auf dem Beleg, sonst der einzige offene Auftrag
  function auftragVorschlag(text, auftraege) {
    var t = String(text || "").toUpperCase(), l = auftraege || [];
    var perNr = l.filter(function (a) { return a.nr && String(a.nr).length >= 5 && t.indexOf(String(a.nr).toUpperCase()) > -1; })[0];
    if (perNr) return { auftrag: perNr, grund: "Auftragsnummer auf dem Beleg" };
    var w = String(text || "").toLowerCase().split(/[^a-zäöüß0-9]+/).filter(function (x) { return x.length >= 4; });
    var perName = l.filter(function (a) { return a.titel && w.some(function (x) { return String(a.titel).toLowerCase().indexOf(x) > -1; }); })[0];
    if (perName) return { auftrag: perName, grund: "Leistung passt zum Auftrag" };
    var offen = l.filter(function (a) { return ["geplant", "in_arbeit"].indexOf(a.status) > -1; });
    if (offen.length === 1) return { auftrag: offen[0], grund: "der einzige offene Auftrag" };
    return null;
  }

  g.KBelegLesen = { erkennen: erkennen, auftragVorschlag: auftragVorschlag, tag: tag, betraege: betraege };
})(typeof window !== "undefined" ? window : globalThis);
