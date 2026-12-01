/* Kundario – Branchen-Startpaket: typische Leistungen und Textbausteine je Gewerk mit einem Klick in den Katalog.
   Preise bleiben bewusst leer (keine erfundenen Preise in echten Angeboten) – der Betrieb trägt seine eigenen ein. */
(function () {
  var V = K.views, DB = window.KDB, h = U.h;
  var L = function (text, einheit, kategorie, typ) { return { text: text, einheit: einheit || "Stk.", kategorie: kategorie, typ: typ || "leistung" }; };
  var T = function (text, kategorie) { return { text: text, einheit: "", kategorie: kategorie || "Textbaustein", typ: "text" }; };
  var ALLGEMEIN = [L("Anfahrt Pauschale", "pauschal", "Allgemein"), L("Arbeitsstunde Geselle", "Std.", "Lohn", "lohn"), L("Arbeitsstunde Meister", "Std.", "Lohn", "lohn"), L("Baustelleneinrichtung und Abdeckarbeiten", "pauschal", "Allgemein"),
    T("Die Arbeiten werden nach Terminabsprache ausgeführt. Bitte sorgen Sie für freien Zugang zu den Arbeitsbereichen."), T("Mehr- oder Minderleistungen werden nach tatsächlichem Aufwand zu den angebotenen Einheitspreisen abgerechnet.")];
  var PAKETE = {
    "Fenster- und Türenbau": [
      L("Kunststofffenster 2-flügelig, 3-fach-Verglasung, Dreh-Kipp", "Stk.", "Fenster"), L("Kunststofffenster 1-flügelig, 3-fach-Verglasung, Dreh-Kipp", "Stk.", "Fenster"), L("Holz-Alu-Fenster 1-flügelig, 3-fach-Verglasung", "Stk.", "Fenster"),
      L("Balkontür 1-flügelig, Kunststoff, 3-fach-Verglasung", "Stk.", "Türen"), L("Haustür Aluminium mit Mehrfachverriegelung", "Stk.", "Türen"), L("Hebe-Schiebe-Tür Kunststoff", "Stk.", "Türen"),
      L("Demontage und Entsorgung Altfenster", "Stk.", "Fenster"), L("Montage nach RAL-Leitfaden mit Anschlussfuge (innen dampfdicht, außen schlagregendicht)", "Stk.", "Montage"),
      L("Fensterbank innen Kunststoff", "lfm", "Fenster"), L("Fensterbank außen Aluminium", "lfm", "Fenster"), L("Beiputzarbeiten Laibung innen", "lfm", "Montage"), L("Insektenschutz-Spannrahmen", "Stk.", "Zubehör"),
      L("Rollladen-Aufsatzkasten mit Alu-Panzer", "Stk.", "Rollladen"), L("Vorbaurollladen Aluminium", "Stk.", "Rollladen"), L("Rollladenmotor Funk, Einbau", "Stk.", "Rollladen"), L("Rollladenpanzer erneuern", "m²", "Rollladen"), L("Gurtwickler tauschen", "Stk.", "Rollladen"),
      L("Markise Gelenkarm, Motor und Funksteuerung", "Stk.", "Sonnenschutz"), L("Außenraffstore Aluminium mit Motor", "Stk.", "Sonnenschutz"), L("Terrassenüberdachung Aluminium mit VSG-Glas", "m²", "Überdachung"),
      L("Fenster einstellen und Beschläge warten", "Stk.", "Wartung"), L("Dichtungen erneuern", "lfm", "Wartung"),
      T("Alle Fenster werden nach Aufmaß vor Ort gefertigt. Lieferzeit derzeit ca. 6–8 Wochen ab Auftragsbestätigung.", "Fenster"), T("Die Montage erfolgt nach den anerkannten Regeln der Technik (RAL-Leitfaden). Putz- und Malerarbeiten an der Laibung sind nicht enthalten, sofern nicht gesondert angeboten.", "Fenster")],
    "SHK": [L("Gas-Brennwerttherme inkl. Montage", "Stk.", "Heizung"), L("Wärmepumpe Luft/Wasser inkl. Montage", "Stk.", "Heizung"), L("Heizkörper tauschen", "Stk.", "Heizung"), L("Hydraulischer Abgleich", "pauschal", "Heizung"), L("Heizungswartung", "pauschal", "Wartung"),
      L("Waschtisch mit Armatur montieren", "Stk.", "Sanitär"), L("WC wandhängend mit Vorwandelement", "Stk.", "Sanitär"), L("Bodengleiche Dusche", "Stk.", "Sanitär"), L("Trinkwasserleitung Edelstahl", "lfm", "Sanitär"), L("Abwasserleitung HT-Rohr", "lfm", "Sanitär"), L("Demontage und Entsorgung Altanlage", "pauschal", "Allgemein")],
    "Elektro": [L("Steckdose Unterputz setzen", "Stk.", "Installation"), L("Schalter Unterputz setzen", "Stk.", "Installation"), L("Leitung NYM-J 3x1,5 verlegen", "lfm", "Installation"), L("Zählerschrank erneuern", "Stk.", "Verteilung"), L("Unterverteilung mit FI/LS", "Stk.", "Verteilung"),
      L("Wallbox 11 kW inkl. Anmeldung beim Netzbetreiber", "Stk.", "E-Mobilität"), L("E-Check (Prüfung ortsfester Anlagen)", "pauschal", "Prüfung"), L("Rauchwarnmelder liefern und montieren", "Stk.", "Sicherheit"), L("LED-Deckenleuchte montieren", "Stk.", "Beleuchtung")],
    "Maler und Lackierer": [L("Wandflächen spachteln Q2", "m²", "Innen"), L("Wandflächen streichen, Dispersion weiß, 2-fach", "m²", "Innen"), L("Decke streichen", "m²", "Innen"), L("Raufaser tapezieren", "m²", "Innen"), L("Tür lackieren", "Stk.", "Lack"),
      L("Fassade reinigen", "m²", "Fassade"), L("Fassade streichen, Silikonharz", "m²", "Fassade"), L("Abdeckarbeiten Boden und Möbel", "pauschal", "Allgemein")],
    "Dachdecker": [L("Dacheindeckung Tondachziegel", "m²", "Dach"), L("Dachrinne Zink erneuern", "lfm", "Entwässerung"), L("Fallrohr Zink", "lfm", "Entwässerung"), L("Zwischensparrendämmung", "m²", "Dämmung"), L("Dachfenster einbauen", "Stk.", "Dachfenster"), L("Gerüst stellen", "m²", "Allgemein"), L("Dachinspektion mit Fotodokumentation", "pauschal", "Wartung")]
  };
  K.startpaket = function (gewerk) { return (PAKETE[gewerk] || []).concat(ALLGEMEIN); };

  /* Drei Angebotsvorlagen je Gewerk – aus denselben typischen Leistungen, Preise bleiben leer. */
  K.startpaketVorlagen = function (gewerk) {
    var gw = PAKETE[gewerk] ? gewerk : "Allgemein", l = K.startpaket(gewerk), leistungen = l.filter(function (x) { return x.typ !== "text"; });
    var pos = function (x) { return { id: U.uuid(), typ: "pos", text: x.text, menge: 1, einheit: x.einheit || "Stk.", preis: 0 }; };
    var anfahrt = leistungen.filter(function (x) { return /anfahrt/i.test(x.text); }).slice(0, 1);
    var arbeit = leistungen.filter(function (x) { return /arbeitsstunde/i.test(x.text); }).slice(0, 1);
    var wartung = leistungen.filter(function (x) { return /wartung|prüfung|e-check|inspektion/i.test(x.text + " " + x.kategorie); });
    var standard = leistungen.slice(0, 4);
    var klein = anfahrt.concat(arbeit).concat(leistungen.filter(function (x) { return !/anfahrt|arbeitsstunde/i.test(x.text); }).slice(0, 2));
    var pflege = (wartung.length ? wartung.slice(0, 4) : leistungen.slice(0, 3)).concat(anfahrt);
    return [
      { titel: gw + ": Standardangebot", einleitung: "vielen Dank für Ihre Anfrage. Gerne bieten wir Ihnen folgende Leistungen an:", positionen: standard.map(pos) },
      { titel: gw + ": Kleinauftrag", einleitung: "vielen Dank für Ihre Anfrage. Für den kleinen Auftrag rechnen wir nach Aufwand ab:", positionen: klein.map(pos) },
      { titel: gw + ": Wartung und Prüfung", einleitung: "vielen Dank für Ihre Anfrage. Die wiederkehrende Wartung bieten wir wie folgt an:", positionen: pflege.map(pos) }
    ].filter(function (v) { return v.positionen.length > 0; });
  };

  K.aktion.startpaket = async function () {
    var gw = (K.ctx.betrieb || {}).gewerk || "", l = K.startpaket(gw), da = await K.liste("artikel", {}).catch(function () { return []; });
    var vorh = da.map(function (a) { return String(a.text).toLowerCase(); }), neu = l.filter(function (x) { return vorh.indexOf(x.text.toLowerCase()) < 0; });
    var vorlagenDa = await K.liste("vorlagen", {}).catch(function () { return []; });
    var namen = vorlagenDa.map(function (v) { return String(v.titel); }), vorlagen = K.startpaketVorlagen(gw).filter(function (v) { return namen.indexOf(v.titel) < 0; });
    if (!neu.length && !vorlagen.length) { U.toast("Das Startpaket ist schon in Ihrem Katalog."); return; }
    var r = await U.dialog("Startpaket " + (PAKETE[gw] ? gw : "Allgemein"), (neu.length ? "<p>" + neu.length + " typische Einträge für Ihren Katalog:</p><ul class=\"sp-liste\">" + neu.map(function (x) { return "<li>" + h(x.text) + " <small>" + h(x.kategorie) + "</small></li>"; }).join("") + "</ul>" : "") +
      (vorlagen.length ? "<p>" + vorlagen.length + " Angebotsvorlagen zum Übernehmen mit einem Tipp:</p><ul class=\"sp-liste\">" + vorlagen.map(function (v) { return "<li><b>" + h(v.titel) + "</b> <small>" + v.positionen.length + " Positionen</small></li>"; }).join("") + "</ul>" : "") +
      "<p class=\"still\">Die Preise bleiben leer – tragen Sie Ihre eigenen ein (im Katalog oder direkt im ersten Angebot). Kundario erfindet keine Preise.</p>",
      [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "In den Katalog übernehmen", primaer: true }]); if (!r || r.wert !== "ok") return;
    for (var i = 0; i < neu.length; i++) await K.neu("artikel", { typ: neu[i].typ, text: neu[i].text, einheit: neu[i].typ === "text" ? "" : (neu[i].einheit || "Stk."), kategorie: neu[i].kategorie, preis: 0, aktiv: true });
    for (var j = 0; j < vorlagen.length; j++) await K.neu("vorlagen", { titel: vorlagen[j].titel, einleitung: vorlagen[j].einleitung, positionen: vorlagen[j].positionen });
    U.toast((neu.length ? neu.length + " Einträge" : "") + (neu.length && vorlagen.length ? " und " : "") + (vorlagen.length ? vorlagen.length + " Vorlagen" : "") + " übernommen – jetzt Ihre Preise eintragen."); K.neuLaden();
  };

  /* Angebot: die drei Vorlagen des Gewerks mit einem Tipp übernehmen */
  var altAngDanach = V.angebote.danach;
  V.angebote.danach = async function (id, extra) {
    if (altAngDanach) await altAngDanach(id, extra);
    if (!id || !K._angebot || K._angebot.status !== "entwurf") return;
    var form = document.getElementById("ang-form"), kn = form && form.querySelector(".knoepfe.links");
    if (!kn || kn.querySelector("[data-a=vorlageSchnell]")) return;
    var gw = (K.ctx.betrieb || {}).gewerk || "", vs = (await K.liste("vorlagen", { sortiere: "titel.asc" }).catch(function () { return []; })).filter(function (v) { return String(v.titel).indexOf(gw + ": ") === 0; });
    if (!vs.length) return;
    kn.insertAdjacentHTML("beforeend", vs.slice(0, 3).map(function (v) { return '<button type="button" class="btn btn-outline klein" data-a="vorlageSchnell" data-id="' + v.id + '" title="' + h(v.titel) + '">' + h(String(v.titel).replace(gw + ": ", "")) + "</button>"; }).join(""));
  };
  K.aktion.vorlageSchnell = async function (el) {
    var f = document.getElementById("ang-form"); if (!f || !K._angebot) return;
    var v = await DB.eins("vorlagen", el.dataset.id); if (!v) throw new Error("Vorlage nicht gefunden.");
    var pos = K.posLesen(f, K._angebot.positionen).filter(function (p) { return p.typ !== "pos" || String(p.text).trim(); });
    (v.positionen || []).forEach(function (p) { pos.push(Object.assign({}, p, { id: U.uuid() })); });
    var s = U.summen(pos, K._angebot.mwst);
    K._angebot = await DB.aendern("angebote", K._angebot.id, { positionen: pos, netto: s.netto, brutto: s.brutto });
    U.toast((v.positionen || []).length + " Positionen aus „" + v.titel + "“ übernommen."); K.neuLaden();
  };

  // Preise nachtragen: alle Einträge ohne Preis in einer Liste zum Durchtippen
  K.aktion.preiseNachtragen = async function () {
    var l = (await K.liste("artikel", { wo: { aktiv: true }, sortiere: "text.asc" })).filter(function (a) { return a.typ !== "text" && !(+a.preis > 0); });
    if (!l.length) { U.toast("Alle Einträge haben einen Preis."); return; }
    var r = await U.dialog("Preise nachtragen (" + l.length + ")", '<p class="still">Netto-Verkaufspreis je Einheit. Leer lassen = später.</p><div class="pn-liste">' + l.map(function (a, i) {
      return '<label class="pn-zeile"><span><b>' + h(a.text) + "</b><small>" + h(a.kategorie || "") + " · je " + h(a.einheit || "Stk.") + '</small></span><span class="pn-feld"><input name="p' + i + '" inputmode="decimal" placeholder="0,00" aria-label="Preis für ' + h(a.text) + '"><i>€</i></span></label>'; }).join("") + "</div>",
      [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "Preise speichern", primaer: true }]); if (!r || r.wert !== "ok") return;
    var n = 0; for (var i = 0; i < l.length; i++) { var v = String(r.daten["p" + i] || "").trim(); if (!v) continue; var z = U.zahl(v); if (!(z > 0)) throw new Error("Bitte einen gültigen Preis für „" + l[i].text + "“ eintragen."); await DB.aendern("artikel", l[i].id, { preis: z }); n++; }
    U.toast(n ? n + " Preise gespeichert." : "Nichts geändert."); K.neuLaden();
  };

  // Im Katalog: Knopf „Startpaket“ und – solange leer – eine Einladung
  var alt = V.katalog;
  V.katalog = async function () {
    var html = await alt.apply(this, arguments), gw = (K.ctx.betrieb || {}).gewerk || "";
    html = html.replace('<button class="btn btn-signal" data-a="katNeu">', '<button class="btn btn-outline" data-a="startpaket">Startpaket ' + h(PAKETE[gw] ? gw : "laden") + '</button><button class="btn btn-signal" data-a="katNeu">');
    if (html.indexOf("Noch leer.") > -1) html = html.replace('<div class="leer"><p>', '<div class="leer"><p><b>Schnell starten:</b> Mit dem Startpaket haben Sie sofort ' + K.startpaket(gw).length + ' typische Leistungen und Textbausteine Ihres Gewerks im Katalog – nur noch Ihre Preise eintragen.</p><p><button class="btn btn-signal" data-a="startpaket">Startpaket übernehmen</button></p><p>');
    var ohne = (await K.liste("artikel", { wo: { aktiv: true } }).catch(function () { return []; })).filter(function (a) { return a.typ !== "text" && !(+a.preis > 0); }).length;
    if (ohne) { var pos = html.indexOf('<div class="tabelle">'); if (pos > -1) html = html.slice(0, pos) + '<div class="hinweis-band"><span><b>' + ohne + (ohne === 1 ? " Eintrag" : " Einträge") + ' ohne Preis.</b> Erst mit Preis kann Kundario sie im Angebotsvorschlag fertig einsetzen.</span><button class="btn btn-signal klein" data-a="preiseNachtragen">Preise nachtragen</button></div>' + html.slice(pos); }
    return html;
  };
  if (alt.danach) V.katalog.danach = alt.danach;
})();

/* Einstellungen: Betriebsdaten zuerst, dazu ein Hinweis, was für gültige Rechnungen noch fehlt */
(function () {
  var V = K.views, h = U.h; if (!V.einstellungen) return; var alt = V.einstellungen.danach;
  V.einstellungen.danach = async function (id, extra) {
    if (alt) await alt(id, extra);
    var f = document.querySelector('#inhalt form[data-f="betrieb"]'), kopf = document.querySelector("#inhalt .seite-kopf"); if (!f || !kopf || document.getElementById("pflicht-band")) return;
    kopf.insertAdjacentElement("afterend", f);
    var b = K.ctx.betrieb || {}, fehlt = [];
    if (!b.strasse) fehlt.push("Straße"); if (!b.plz) fehlt.push("PLZ"); if (!b.ort) fehlt.push("Ort");
    if (!b.steuernummer && !b.ust_id) fehlt.push("Steuernummer oder USt-IdNr."); if (!b.iban) fehlt.push("IBAN");
    f.insertAdjacentHTML("beforebegin", fehlt.length ? '<div class="hinweis-band" id="pflicht-band"><span><b>Für gültige Rechnungen fehlt noch:</b> ' + h(fehlt.join(", ")) + ".</span></div>" : '<div class="hinweis-band ok-band" id="pflicht-band"><span><b>✓ Betriebsdaten vollständig</b> – Ihre Rechnungen enthalten alle Pflichtangaben.</span></div>');
  };
})();

/* Kundenakte: Route zur Adresse, am Handy Vorgänge zuerst, selten genutzte Felder eingeklappt */
(function () {
  var V = K.views, h = U.h; if (!V.kunden) return; var alt = V.kunden.danach;
  V.kunden.danach = async function (id, extra) {
    if (alt) await alt(id, extra);
    if (!id || id === "neu" || document.querySelector("#inhalt .kd-weitere")) return;
    var k = await window.KDB.eins("kunden", id).catch(function () { return null; }); if (!k) return;
    var knoepfe = document.querySelector("#inhalt .seite-kopf .kopf-knoepfe") || document.querySelector("#inhalt .seite-kopf");
    var adr = [k.strasse, [k.plz, k.ort].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    if (adr && knoepfe && !document.querySelector("#inhalt .kd-route")) { var a = document.createElement("a"); a.className = "btn btn-outline kd-route"; a.target = "_blank"; a.rel = "noopener"; a.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(adr); a.textContent = "Route"; var neu = knoepfe.querySelector(".btn-signal"); if (neu) neu.insertAdjacentElement("beforebegin", a); else knoepfe.appendChild(a); }
    var form = document.querySelector('#inhalt form [name="rechnungsadresse"]'); form = form && form.closest("form"); if (!form) return;
    var raster = form.querySelector(".raster"); if (raster && raster.parentElement) raster.parentElement.closest(".raster-2") && raster.closest(".raster-2").classList.add("kd-raster");
    var felder = ["rechnungsadresse", "weitere", "ust_id", "leitweg_id"].map(function (n) { var el = form.querySelector('[name="' + n + '"]'); return el && el.closest(".fld"); }).filter(Boolean); if (!felder.length) return;
    var voll = felder.some(function (f) { var i = f.querySelector("input, textarea"); return i && String(i.value).trim(); });
    var d = document.createElement("details"); d.className = "kd-weitere"; d.open = voll; d.innerHTML = '<summary>Weitere Angaben <small>Rechnungsadresse, Ansprechpartner, USt-IdNr., E-Rechnung</small></summary><div class="raster"></div>';
    felder[0].insertAdjacentElement("beforebegin", d); var ziel = d.querySelector(".raster");
    felder.forEach(function (f) { var nx = f.nextElementSibling; ziel.appendChild(f); if (nx && nx.matches && nx.matches("button.mic, .mic-knopf, [data-a=diktat]")) ziel.appendChild(nx); });
  };
})();
