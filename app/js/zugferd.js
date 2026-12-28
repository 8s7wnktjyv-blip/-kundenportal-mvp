/* Kundario – Factur-X / ZUGFeRD EN 16931, PDF/A-3b lokal im Browser */
(function () {
  "use strict";
  var DB = window.KDB;
  var NS = "urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&apos;" }[c]; }); };
  var cents = function (n) { return (Math.round((+n || 0) * 100) / 100).toFixed(2); };
  var decimal = function (n, places) { return (+n || 0).toFixed(places || 2).replace(/\.?0+$/, ""); };
  var iso = function (s) { var d = String(s || "").replace(/[^0-9]/g, ""); return d.length === 8 ? d : ""; };
  var taxInfo = function (r) {
    if (r.steuerfall === "13b") return { code: "AE", rate: "0.00", reason: "Steuerschuldnerschaft des Leistungsempfängers" };
    if (r.steuerfall === "kleinunternehmer") return { code: "E", rate: "0.00", reason: "Kleinunternehmer gemäß § 19 UStG" };
    if (+r.mwst > 0) return { code: "S", rate: cents(r.mwst), reason: "" };
    return { code: "Z", rate: "0.00", reason: "" };
  };
  var unit = function (e) {
    e = String(e || "").toLowerCase();
    return /std|h$/.test(e) ? "HUR" : /^m²|m2|qm/.test(e) ? "MTK" : /^m³|m3/.test(e) ? "MTQ" : /^lfm|^m$/.test(e) ? "MTR" : /kg/.test(e) ? "KGM" : /^l$/.test(e) ? "LTR" : /pausch/.test(e) ? "LS" : "H87";
  };
  var partyXml = function (p, seller) {
    p = p || {};
    var contact = seller && (p.telefon || p.email) ? '<ram:DefinedTradeContact><ram:PersonName>' + esc(p.inhaber || p.name) + '</ram:PersonName>' +
      (p.telefon ? '<ram:TelephoneUniversalCommunication><ram:CompleteNumber>' + esc(p.telefon) + '</ram:CompleteNumber></ram:TelephoneUniversalCommunication>' : '') +
      (p.email ? '<ram:EmailURIUniversalCommunication><ram:URIID>' + esc(p.email) + '</ram:URIID></ram:EmailURIUniversalCommunication>' : '') + '</ram:DefinedTradeContact>' : '';
    var address = '<ram:PostalTradeAddress>' + (p.plz ? '<ram:PostcodeCode>' + esc(p.plz) + '</ram:PostcodeCode>' : '') +
      (p.strasse ? '<ram:LineOne>' + esc(p.strasse) + '</ram:LineOne>' : '') + (p.ort ? '<ram:CityName>' + esc(p.ort) + '</ram:CityName>' : '') +
      '<ram:CountryID>DE</ram:CountryID></ram:PostalTradeAddress>';
    var email = p.email ? '<ram:URIUniversalCommunication><ram:URIID schemeID="EM">' + esc(p.email) + '</ram:URIID></ram:URIUniversalCommunication>' : '';
    // BR-CO-26: Der Verkäufer braucht eine Kennung. Ohne USt-IdNr. (BT-31) dient
    // die Steuernummer als gesetzliche Registrierung (BT-30), wie in der XRechnung.
    var legal = seller && !p.ust_id && p.steuernummer ? '<ram:SpecifiedLegalOrganization><ram:ID>' + esc(p.steuernummer) + '</ram:ID></ram:SpecifiedLegalOrganization>' : '';
    var tax = (p.ust_id ? '<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">' + esc(p.ust_id) + '</ram:ID></ram:SpecifiedTaxRegistration>' : '') +
      (seller && p.steuernummer ? '<ram:SpecifiedTaxRegistration><ram:ID schemeID="FC">' + esc(p.steuernummer) + '</ram:ID></ram:SpecifiedTaxRegistration>' : '');
    var tag = seller ? "SellerTradeParty" : "BuyerTradeParty";
    return '<ram:' + tag + '><ram:Name>' + esc(p.name) + '</ram:Name>' + legal + contact + address + email + tax + '</ram:' + tag + '>';
  };
  K.zugferdXml = function (r, kundeAktuell, betriebAktuell) {
    var d = r.dokument || {}, b = betriebAktuell || d.absender || K.ctx.betrieb, k = d.empfaenger || kundeAktuell || {};
    var pos = (r.positionen || []).filter(function (p) { return p.typ === "pos" && !p.optional && String(p.text || "").trim(); });
    if (!pos.length) throw new Error("Für die E-Rechnung ist mindestens eine Rechnungsposition erforderlich.");
    var issue = iso(r.datum), due = iso(r.faellig), tx = taxInfo(r);
    if (!issue || !due || !r.nr || !b.name || !b.strasse || !b.plz || !b.ort || !k.name || !k.strasse || !k.plz || !k.ort) throw new Error("Rechnungsnummer, gültige Daten und vollständige Absender- und Empfängeranschriften sind erforderlich.");
    var lines = pos.map(function (p, i) {
      var qty = Math.abs(+p.menge || 0), line = Math.abs(+U.posNetto(p) || 0), price = qty ? line / qty : line;
      if (!(qty > 0)) throw new Error("Die Menge jeder Rechnungsposition muss größer als null sein.");
      return '<ram:IncludedSupplyChainTradeLineItem><ram:AssociatedDocumentLineDocument><ram:LineID>' + (i + 1) + '</ram:LineID></ram:AssociatedDocumentLineDocument>' +
        '<ram:SpecifiedTradeProduct><ram:Name>' + esc(p.text) + '</ram:Name>' + (p.langtext ? '<ram:Description>' + esc(p.langtext) + '</ram:Description>' : '') + '</ram:SpecifiedTradeProduct>' +
        '<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>' + decimal(price, 6) + '</ram:ChargeAmount><ram:BasisQuantity unitCode="' + unit(p.einheit) + '">1</ram:BasisQuantity></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>' +
        '<ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="' + unit(p.einheit) + '">' + decimal(qty, 4) + '</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>' +
        '<ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>' + tx.code + '</ram:CategoryCode><ram:RateApplicablePercent>' + tx.rate + '</ram:RateApplicablePercent></ram:ApplicableTradeTax>' +
        '<ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>' + cents(line) + '</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>';
    }).join("");
    var net = Math.abs(+r.netto || 0), gross = Math.abs(+r.brutto || 0), vat = Math.abs(gross - net);
    var lineSum = pos.reduce(function (sum, p) { return sum + Math.abs(+U.posNetto(p) || 0); }, 0);
    if (Math.abs(lineSum - net) > 0.01 || Math.abs((net + vat) - gross) > 0.01) throw new Error("Die Rechnungspositionen stimmen nicht mit den gespeicherten Summen überein. Bitte Rechnung prüfen.");
    var payment = b.iban ? '<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode><ram:Information>' + esc(r.nr) + '</ram:Information><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>' + esc(String(b.iban).replace(/\s/g, "")) + '</ram:IBANID></ram:PayeePartyCreditorFinancialAccount>' +
      (b.bic ? '<ram:PayeeSpecifiedCreditorFinancialInstitution><ram:BICID>' + esc(b.bic) + '</ram:BICID></ram:PayeeSpecifiedCreditorFinancialInstitution>' : '') + '</ram:SpecifiedTradeSettlementPaymentMeans>' : '';
    var note = r.leistungszeitraum ? '<ram:IncludedNote><ram:Content>Leistungszeitraum: ' + esc(r.leistungszeitraum) + '</ram:Content></ram:IncludedNote>' : '';
    var exemption = tx.reason ? '<ram:ExemptionReason>' + esc(tx.reason) + '</ram:ExemptionReason>' : '';
    var typ = r.art === "gutschrift" ? "381" : r.art === "abschlag" ? "326" : "380";
    return '<?xml version="1.0" encoding="UTF-8"?>\n<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="' + NS + '" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">' +
      '<rsm:ExchangedDocumentContext><ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter></rsm:ExchangedDocumentContext>' +
      '<rsm:ExchangedDocument><ram:ID>' + esc(r.nr) + '</ram:ID><ram:TypeCode>' + typ + '</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">' + issue + '</udt:DateTimeString></ram:IssueDateTime>' + note + '</rsm:ExchangedDocument>' +
      '<rsm:SupplyChainTradeTransaction>' + lines + '<ram:ApplicableHeaderTradeAgreement>' + (k.leitweg_id ? '<ram:BuyerReference>' + esc(k.leitweg_id) + '</ram:BuyerReference>' : '') + partyXml(b, true) + partyXml(k, false) + '</ram:ApplicableHeaderTradeAgreement>' +
      '<ram:ApplicableHeaderTradeDelivery/><ram:ApplicableHeaderTradeSettlement><ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>' + payment +
      '<ram:ApplicableTradeTax><ram:CalculatedAmount>' + cents(vat) + '</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode><ram:BasisAmount>' + cents(net) + '</ram:BasisAmount><ram:CategoryCode>' + tx.code + '</ram:CategoryCode><ram:RateApplicablePercent>' + tx.rate + '</ram:RateApplicablePercent>' + exemption + '</ram:ApplicableTradeTax>' +
      '<ram:SpecifiedTradePaymentTerms><ram:Description>Zahlbar bis ' + due.slice(0, 4) + '-' + due.slice(4, 6) + '-' + due.slice(6, 8) + '</ram:Description><ram:DueDateDateTime><udt:DateTimeString format="102">' + due + '</udt:DateTimeString></ram:DueDateDateTime></ram:SpecifiedTradePaymentTerms>' +
      '<ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>' + cents(net) + '</ram:LineTotalAmount><ram:TaxBasisTotalAmount>' + cents(net) + '</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="EUR">' + cents(vat) + '</ram:TaxTotalAmount><ram:GrandTotalAmount>' + cents(gross) + '</ram:GrandTotalAmount><ram:DuePayableAmount>' + cents(gross) + '</ram:DuePayableAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement></rsm:SupplyChainTradeTransaction></rsm:CrossIndustryInvoice>';
  };
  var xmp = function (title, seller, date) {
    var stamp = date.toISOString().replace(/\.\d{3}Z$/, "Z");
    var properties = [["DocumentFileName", "name of the embedded XML invoice file"], ["DocumentType", "INVOICE"], ["Version", "The actual version of the Factur-X XML schema"], ["ConformanceLevel", "The conformance level of the embedded Factur-X data"]];
    return '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Kundario"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
      '<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>' +
      '<rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:DocumentType>INVOICE</fx:DocumentType><fx:Version>1.0</fx:Version></rdf:Description>' +
      '<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#"><pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>' +
      properties.map(function (p) { return '<rdf:li rdf:parseType="Resource"><pdfaProperty:name>' + p[0] + '</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>' + p[1] + '</pdfaProperty:description></rdf:li>'; }).join("") +
      '</rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description>' +
      '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">' + esc(title) + '</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>' + esc(seller || "") + '</rdf:li></rdf:Seq></dc:creator><xmp:CreateDate>' + stamp + '</xmp:CreateDate><xmp:ModifyDate>' + stamp + '</xmp:ModifyDate><xmp:MetadataDate>' + stamp + '</xmp:MetadataDate></rdf:Description>' +
      '</rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
  };
  /* pdf-lib + fontkit (zusammen rund 1,3 MB) erst beim ZUGFeRD-/PDF-Export
     laden, nicht beim App-Start – gleiches Muster wie die Texterkennung in
     belege.js. Nach dem ersten Online-Export liegen beide im SW-Runtime-Cache
     und gehen dann auch offline. */
  K.pdfLibLaden = function () {
    if (window.PDFLib && window.fontkit) return Promise.resolve();
    if (K._pdfLib) return K._pdfLib;
    var laden = function (src, da) {
      return new Promise(function (ok, nein) {
        var s = document.createElement("script");
        s.src = src;
        s.onload = function () { da() ? ok() : nein(new Error(src)); };
        s.onerror = function () { nein(new Error(src)); };
        document.head.appendChild(s);
      });
    };
    K._pdfLib = Promise.all([
      laden("vendor/pdf-lib-1.17.1.min.js?v=20261228-38", function () { return !!window.PDFLib; }),
      laden("vendor/fontkit-1.1.1.umd.min.js?v=20261228-38", function () { return !!window.fontkit; })
    ]).catch(function () {
      K._pdfLib = null;   // Fehlversuch nicht merken: nächster Export darf es erneut versuchen
      throw new Error("Die PDF-Bibliothek für den ZUGFeRD-Export konnte nicht geladen werden. Bitte Verbindung prüfen und erneut versuchen – ohne Netz geht der Export nur, wenn er auf diesem Gerät schon einmal online lief.");
    });
    return K._pdfLib;
  };
  var pdfBytes = async function (r, k, b) {
    await K.pdfLibLaden();
    var PDF = window.PDFLib, doc = await PDF.PDFDocument.create(), today = new Date();
    doc.registerFontkit(window.fontkit);
    var fontRes = await fetch("../fonts/Figtree-Regular.ttf"), iccRes = await fetch("vendor/sRGB2014.icc");
    if (!fontRes.ok || !iccRes.ok) throw new Error("Schrift oder sRGB-Farbprofil für das PDF/A konnten nicht geladen werden. Bitte Verbindung prüfen und erneut versuchen – ohne Netz geht der Export nur, wenn er auf diesem Gerät schon einmal online lief.");
    var font = await doc.embedFont(await fontRes.arrayBuffer(), { subset: true }), icc = new Uint8Array(await iccRes.arrayBuffer());
    var black = PDF.rgb(0.15, 0.16, 0.17), muted = PDF.rgb(0.38, 0.4, 0.42), signal = PDF.rgb(0.13, 0.32, 0.55), pale = PDF.rgb(0.93, 0.95, 0.97);
    var page, y, left = 48, right = 547, width = right - left;
    var newPage = function () { page = doc.addPage(PDF.PageSizes.A4); y = 790; };
    var rightText = function (value, x, yy, size, color) { var s = String(value || ""); page.drawText(s, { x: x - font.widthOfTextAtSize(s, size), y: yy, size: size, font: font, color: color || black }); };
    var line = function (x1, y1, x2, y2, color, thickness) { page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, color: color || muted, thickness: thickness || 0.5 }); };
    var wrap = function (value, max, size) { var words = String(value || "").split(/\s+/), out = [], row = ""; words.forEach(function (word) { var trial = row ? row + " " + word : word; if (row && font.widthOfTextAtSize(trial, size) > max) { out.push(row); row = word; } else row = trial; }); if (row) out.push(row); return out.length ? out : [""]; };
    var text = function (value, x, yy, max, size, color, leading) { var rows = wrap(value, max, size), gap = leading || size * 1.35; rows.forEach(function (s, i) { page.drawText(s, { x: x, y: yy - i * gap, size: size, font: font, color: color || black }); }); return yy - rows.length * gap; };
    var xml = K.zugferdXml(r, k, b), tx = taxInfo(r), pos = (r.positionen || []).filter(function (p) { return p.typ === "pos" && !p.optional && String(p.text || "").trim(); });
    var title = (r.art === "gutschrift" ? "Gutschrift " : r.art === "abschlag" ? "Abschlagsrechnung " : "Rechnung ") + (r.nr || "");
    var header = function () { page.drawRectangle({ x: left, y: y - 5, width: width, height: 20, color: pale }); page.drawText("Leistung", { x: left + 6, y: y + 1, size: 8, font: font, color: muted }); rightText("Menge", 380, y + 1, 8, muted); rightText("Einzelpreis netto", 468, y + 1, 8, muted); rightText("Netto", right - 6, y + 1, 8, muted); y -= 24; };
    newPage();
    page.drawText(b.name || "Rechnung", { x: left, y: y, size: 21, font: font, color: signal }); rightText("E-RECHNUNG", right, y + 5, 9, muted); y -= 20;
    y = text([b.strasse, [b.plz, b.ort].filter(Boolean).join(" ")].filter(Boolean).join(" · "), left, y, width, 9, muted) - 20;
    line(left, y, right, y, pale, 1); y -= 22;
    y = text(b.name || "", left, y, 250, 11, black) - 1;
    y = text([b.strasse, [b.plz, b.ort].filter(Boolean).join(" ")].filter(Boolean).join(" · "), left, y, 250, 10, black) - 10;
    y = text(k.name || "", left, y, 250, 12, black) - 1;
    y = text([k.strasse, [k.plz, k.ort].filter(Boolean).join(" ")].filter(Boolean).join(" · "), left, y, 250, 10, black) - 18;
    page.drawText(title, { x: left, y: y, size: 19, font: font, color: black }); y -= 28;
    [["Rechnungsdatum", r.datum ? U.datum(r.datum) : ""], ["Fällig am", r.faellig ? U.datum(r.faellig) : ""], ["Leistungszeitraum", r.leistungszeitraum || ""]].forEach(function (d, i) { var x = left + i * 165; page.drawText(d[0], { x: x, y: y, size: 8, font: font, color: muted }); text(d[1] || "–", x, y - 13, 150, 9, black); }); y -= 34;
    header();
    pos.forEach(function (p) {
      var desc = [p.text, p.langtext].filter(Boolean).join(" — "), rows = wrap(desc, 260, 9), height = Math.max(24, rows.length * 12 + 8);
      if (y - height < 105) { newPage(); header(); }
      rows.forEach(function (row, i) { page.drawText(row, { x: left + 6, y: y - i * 12, size: 9, font: font, color: black }); });
      rightText(decimal(Math.abs(+p.menge || 0), 3) + " " + (p.einheit || ""), 380, y, 8, black);
      rightText(U.eur(Math.abs(+U.posNetto(p) || 0) / (Math.abs(+p.menge || 0) || 1)), 468, y, 8, black);
      rightText(U.eur(Math.abs(+U.posNetto(p) || 0)), right - 6, y, 8, black);
      y -= height; line(left, y + 3, right, y + 3, pale, 0.5);
    });
    if (y < 190) newPage();
    y -= 8;
    var net = Math.abs(+r.netto || 0), gross = Math.abs(+r.brutto || 0), vat = Math.abs(gross - net);
    rightText("Summe netto", right - 6, y, 9, black); rightText(U.eur(net), right, y, 9, black); y -= 16;
    rightText(tx.code === "AE" ? "Umsatzsteuer: § 13b" : tx.code === "E" ? "Umsatzsteuer: § 19 UStG" : "Umsatzsteuer " + U.zahlText(r.mwst) + " %", right - 6, y, 9, black); rightText(U.eur(vat), right, y, 9, black); y -= 19;
    line(left + 280, y + 12, right, y + 12, signal, 1);
    rightText("Gesamtbetrag", right - 6, y - 2, 12, signal); rightText(U.eur(gross), right, y - 2, 12, signal); y -= 28;
    if (tx.reason) y = text(tx.reason, left, y, width, 9, muted) - 8;
    if (b.iban) { y -= 4; y = text("Zahlung per Überweisung", left, y, width, 10, black) - 2; y = text([b.bank, "IBAN " + String(b.iban).replace(/\s/g, ""), b.bic ? "BIC " + b.bic : "", "Verwendungszweck " + r.nr].filter(Boolean).join(" · "), left, y, width, 9, muted) - 2; }
    var transfer = U.epcQr ? U.epcQr(r, b) : null;
    if (transfer) {
      if (y < 210) newPage();
      var qSize = 104, count = transfer.qr.getModuleCount(), cell = qSize / (count + 8), qx = left, qy = y - 125;
      page.drawRectangle({ x: qx, y: qy, width: qSize, height: qSize, color: PDF.rgb(1, 1, 1), borderColor: pale, borderWidth: 0.5 });
      for (var row = 0; row < count; row++) for (var col = 0; col < count; col++) if (transfer.qr.isDark(row, col)) {
        page.drawRectangle({ x: qx + (col + 4) * cell, y: qy + qSize - (row + 5) * cell, width: cell, height: cell, color: black });
      }
      page.drawText("Per SEPA überweisen", { x: left + 120, y: qy + qSize - 20, size: 10, font: font, color: black });
      text("Banking-App öffnen und Code scannen.", left + 120, qy + qSize - 36, width - 120, 8, black);
      text("Empfänger: " + transfer.name, left + 120, qy + qSize - 52, width - 120, 8, black);
      text("IBAN: " + transfer.iban, left + 120, qy + qSize - 68, width - 120, 8, black);
      text("Betrag offen: " + U.eur(transfer.amount), left + 120, qy + qSize - 84, width - 120, 8, black);
      text("Verwendungszweck: " + transfer.reference, left + 120, qy + qSize - 100, width - 120, 8, black);
    }
    page.drawText("Kundario · Factur-X EN 16931", { x: left, y: 30, size: 8, font: font, color: muted });
    doc.setTitle(title); doc.setAuthor(b.name || ""); doc.setSubject("Factur-X EN 16931"); doc.setCreator("Kundario"); doc.setLanguage("de-DE"); doc.setCreationDate(today); doc.setModificationDate(today);
    var ctx = doc.context, profileRef = ctx.register(ctx.stream(icc, { N: 3 }));
    var oi = ctx.register(ctx.obj({ Type: "OutputIntent", S: "GTS_PDFA1", OutputConditionIdentifier: PDF.PDFString.of("sRGB IEC61966-2.1"), Info: PDF.PDFString.of("sRGB IEC61966-2.1"), DestOutputProfile: profileRef }));
    doc.catalog.set(PDF.PDFName.of("OutputIntents"), ctx.obj([oi]));
    var metadata = ctx.register(ctx.stream(new TextEncoder().encode(xmp(title, b.name || "", today)), { Type: "Metadata", Subtype: "XML" }));
    doc.catalog.set(PDF.PDFName.of("Metadata"), metadata);
    var fileId = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    ctx.trailerInfo.ID = ctx.obj([PDF.PDFHexString.of(fileId), PDF.PDFHexString.of(fileId)]);
    await doc.attach(new TextEncoder().encode(xml), "factur-x.xml", { mimeType: "text/xml", description: "Factur-X EN 16931 invoice data", creationDate: today, modificationDate: today, afRelationship: PDF.AFRelationship.Alternative });
    return doc.save({ useObjectStreams: false });
  };
  // Für den Gesamtexport (V1): dieselbe PDF/A-3b-Rechnung als Bytes
  K.zugferdPdf = async function (r, k, b) { return pdfBytes(r, k || {}, b || K.ctx.betrieb); };
  K.aktion.zugferd = async function (el) {
    var r = await DB.eins("rechnungen", el.dataset.id);
    if (!r || r.status === "entwurf" || r.status === "storniert") throw new Error("Nur eine gestellte, nicht stornierte Rechnung kann als ZUGFeRD erstellt werden.");
    var d = r.dokument || {}, k = d.empfaenger || (r.kunde_id ? await DB.eins("kunden", r.kunde_id) : {}), b = d.absender || K.ctx.betrieb;
    r.bezahlt = (await K.liste("zahlungen", { wo: { rechnung_id: r.id } })).reduce(function (sum, z) { return sum + (+z.betrag || 0); }, 0);
    if (!b || !b.strasse || !b.plz || !b.ort) throw new Error("Für die E-Rechnung fehlen Straße, PLZ oder Ort des Betriebs.");
    if (!k || !k.name || !k.strasse || !k.plz || !k.ort) throw new Error("Für die E-Rechnung fehlen Name oder vollständige Anschrift des Kunden.");
    var data = await pdfBytes(r, k, b), url = URL.createObjectURL(new Blob([data], { type: "application/pdf" })), a = document.createElement("a");
    a.href = url; a.download = r.nr + "-zugferd.pdf"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    U.toast("ZUGFeRD-Rechnung erstellt. PDF und XML wurden lokal auf diesem Gerät erzeugt.");
  };
})();
