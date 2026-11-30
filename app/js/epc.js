/* Kundario – EPC-QR-Code für SEPA-Überweisungen (GiroCode) */
(function () {
  "use strict";
  if (window.qrcode && window.qrcode.stringToBytesFuncs && window.qrcode.stringToBytesFuncs["UTF-8"]) {
    window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs["UTF-8"];
  }
  function text(value, max) {
    return Array.from(String(value == null ? "" : value).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim()).slice(0, max).join("");
  }
  function validIban(value) {
    var iban = String(value || "").replace(/\s/g, "").toUpperCase();
    if (iban.length < 15 || iban.length > 34 || !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return "";
    var check = iban.slice(4) + iban.slice(0, 4), rest = 0;
    for (var i = 0; i < check.length; i++) {
      var c = check.charAt(i), digits = c >= "A" && c <= "Z" ? String(c.charCodeAt(0) - 55) : c;
      for (var j = 0; j < digits.length; j++) rest = (rest * 10 + +digits.charAt(j)) % 97;
    }
    return rest === 1 ? iban : "";
  }
  U.epcQr = function (rechnung, betrieb) {
    if (!window.qrcode || !rechnung || !betrieb || !rechnung.nr || rechnung.status === "entwurf" || rechnung.status === "storniert" || rechnung.art === "gutschrift") return null;
    var name = text(betrieb.name, 70), iban = validIban(betrieb.iban), brutto = Number(rechnung.brutto), bezahlt = Number(rechnung.bezahlt || 0);
    var amount = Math.round((brutto - bezahlt) * 100) / 100;
    if (!name || !iban || !isFinite(amount) || amount < 0.01 || amount > 999999999.99) return null;
    var bic = String(betrieb.bic || "").replace(/\s/g, "").toUpperCase();
    if (!/^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/.test(bic)) bic = "";
    var eea = { AT: 1, BE: 1, BG: 1, CY: 1, CZ: 1, DE: 1, DK: 1, EE: 1, ES: 1, FI: 1, FR: 1, GR: 1, HR: 1, HU: 1, IE: 1, IS: 1, IT: 1, LI: 1, LT: 1, LU: 1, LV: 1, MT: 1, NL: 1, NO: 1, PL: 1, PT: 1, RO: 1, SE: 1, SI: 1, SK: 1 };
    if (!bic && !eea[iban.slice(0, 2)]) return null;
    var reference = text("Rechnung " + rechnung.nr, 140);
    var payload = ["BCD", "002", "1", "SCT", bic, name, iban, "EUR" + amount.toFixed(2).replace(/\.?0+$/, ""), "", "", reference, ""].join("\n");
    if (new TextEncoder().encode(payload).length > 331) return null;
    var code = null;
    for (var version = 1; version <= 13 && !code; version++) {
      try {
        var candidate = window.qrcode(version, "M");
        candidate.addData(payload, "Byte"); candidate.make(); code = candidate;
      } catch (e) { /* Mit der nächsten zulässigen QR-Version versuchen. */ }
    }
    return code ? { qr: code, payload: payload, amount: amount, name: name, iban: iban, reference: reference } : null;
  };
  U.epcSvg = function (payment) {
    return payment ? payment.qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: "SEPA-Überweisungs-QR-Code", title: "SEPA-Überweisungsdaten" }) : "";
  };
})();
