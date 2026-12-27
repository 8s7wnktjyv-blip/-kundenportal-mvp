/* Kundario – Fristen-Service für Hausverwaltungen: Objekte, Anlagen, Fristen, Heizungsprüfung § 60b
   Inhalt § 60b wie in der freigegebenen Website-Vorschau (Stand November 2026). Keine Rechtsberatung. */
(function () {
  "use strict";
  var K = window.K, U = window.U, DB = window.KDB, V = K.views, h = U.h;

  var ARTEN = [["heizkessel", "Heizkessel (Gas, Öl, Pellets o. Ä., Wasser als Wärmeträger)"], ["waermepumpe", "Wärmepumpe"], ["fernwaerme", "Fernwärme"], ["sonstige", "Sonstige Anlage"]];
  var ART_NAME = { heizkessel: "Heizkessel", waermepumpe: "Wärmepumpe", fernwaerme: "Fernwärme", sonstige: "Sonstige Anlage" };
  var ST = { offen: ["offen", "warn"], beauftragt: ["beauftragt", "info"], erledigt: ["erledigt", "ok"] };
  var STICHTAG_ALT = "2027-09-30";
  var monatsende = function (j, m) { var d = new Date(j, m, 0); return U.isoTag(new Date(j, m - 1, d.getDate(), 12)); };

  /* ---------- § 60b: Heizungsprüfung ----------
     betroffen: ab 6 Wohnungen/Einheiten, Heizkessel mit Wasser als Wärmeträger (keine Wärmepumpe)
     eingebaut vor dem 01.10.2009 → Prüfung bis 30.09.2027
     eingebaut ab dem 01.10.2009 → innerhalb eines Jahres, nachdem die Heizung 15 Jahre alt ist (= 16 Jahre nach Einbau)
     Fehlt der Einbaumonat, rechnet Kundario mit dem frühestmöglichen Termin und bittet um Ergänzung. */
  K.frist60b = function (objekt, anlage) {
    var e = +objekt.einheiten || 0, j = +anlage.einbau_jahr || 0, m = +anlage.einbau_monat || 0;
    if (anlage.art === "waermepumpe") return { betroffen: false, grund: "Wärmepumpe: eigene Prüfregeln, im Einzelfall klären (Änderungen zum 01.01.2027 angekündigt)." };
    if (anlage.art !== "heizkessel") return { betroffen: false, grund: "Keine Heizungsprüfung nach § 60b nötig." };
    if (e < 6) return { betroffen: false, grund: "Unter 6 Wohnungen oder Einheiten: nicht betroffen." };
    if (!j) return { betroffen: true, faellig: null, grund: "Einbaujahr fehlt – bitte ergänzen, dann rechnet Kundario die Frist." };
    if (j < 2009 || (j === 2009 && m && m < 10)) return { betroffen: true, faellig: STICHTAG_ALT, grund: "Eingebaut vor dem 01.10.2009: Prüfung bis spätestens 30.09.2027." };
    if (j === 2009 && !m) return { betroffen: true, faellig: monatsende(2025, 10), monatFehlt: true, grund: "Einbau 2009 ohne Monat: Kundario rechnet vorsichtig mit Oktober 2009 (Frist 31.10.2025). Bitte Einbaumonat ergänzen." };
    var faellig = monatsende(j + 16, m || 1);
    return { betroffen: true, faellig: faellig, monatFehlt: !m, grund: "Eingebaut " + (m ? ("0" + m).slice(-2) + "/" : "") + j + ": Prüfung innerhalb eines Jahres, nachdem die Heizung 15 Jahre alt ist – bis " + U.datum(faellig) + "." + (m ? "" : " Einbaumonat fehlt, Kundario rechnet vorsichtig mit Januar.") };
  };
  // Fristen nach § 60b für ein Objekt anlegen, anpassen oder entfernen (erledigte bleiben unangetastet)
  K.fristen60bAbgleichen = async function (objektId) {
    var o = await DB.eins("objekte", objektId); if (!o) return;
    var an = await K.liste("anlagen", { wo: { objekt_id: objektId } }), fr = await K.liste("fristen", { wo: { objekt_id: objektId, grundlage: "60b" } });
    for (var a of an) {
      var r = K.frist60b(o, a), meine = fr.filter(function (f) { return f.anlage_id === a.id; }), offen = meine.filter(function (f) { return f.status !== "erledigt"; })[0], erledigt = meine.some(function (f) { return f.status === "erledigt"; });
      var titel = "Heizungsprüfung § 60b" + (a.bezeichnung ? " – " + a.bezeichnung : "");
      if (r.betroffen && r.faellig && !erledigt) {
        if (!offen) await K.neu("fristen", { objekt_id: objektId, anlage_id: a.id, titel: titel, grundlage: "60b", faellig: r.faellig, status: "offen", notiz: r.grund });
        else if (offen.faellig !== r.faellig || offen.titel !== titel) await DB.aendern("fristen", offen.id, { faellig: r.faellig, titel: titel, notiz: r.grund });
      } else if (offen && offen.status === "offen" && (!r.betroffen || !r.faellig)) await DB.loeschen("fristen", offen.id);
    }
    for (var f of fr) if (f.status === "offen" && !an.some(function (a) { return a.id === f.anlage_id; })) await DB.loeschen("fristen", f.id);
  };

  /* ---------- Hilfen ---------- */
  var heute = function () { return U.isoTag(); };
  K.fristLage = function (f) {
    if (f.status === "erledigt") return { klasse: "ok", text: "erledigt" + (f.erledigt_am ? " am " + U.datum(f.erledigt_am) : "") };
    var tage = Math.round((new Date(f.faellig + "T12:00") - new Date(heute() + "T12:00")) / 864e5);
    if (tage < 0) return { klasse: "rot", text: "überfällig seit " + (-tage) + " Tag" + (tage === -1 ? "" : "en"), tage: tage };
    if (tage <= 90) return { klasse: "warn", text: tage === 0 ? "heute fällig" : "in " + tage + " Tag" + (tage === 1 ? "" : "en"), tage: tage };
    return { klasse: "aus", text: "in " + Math.round(tage / 30.4) + " Monaten", tage: tage };
  };
  var objektMap = async function () { var m = {}; (await K.liste("objekte")).forEach(function (o) { m[o.id] = o; }); return m; };
  var adresse = function (o) { return [o.strasse, [o.plz, o.ort].filter(Boolean).join(" ")].filter(Boolean).join(", "); };
  function fristZeile(f, om, mitObjekt) {
    var l = K.fristLage(f), o = om[f.objekt_id] || {};
    return "<tr><td>" + U.datum(f.faellig) + '<br><span class="pill ' + l.klasse + '">' + h(l.text) + "</span></td>" + (mitObjekt ? '<td><a href="#/objekte/' + f.objekt_id + '">' + h(o.name || "") + "</a></td>" : "") +
      "<td><b>" + h(f.titel) + "</b>" + (f.fachbetrieb ? "<br><small>Fachbetrieb: " + h(f.fachbetrieb) + "</small>" : "") + (f.intervall_monate ? "<br><small>wiederkehrend alle " + f.intervall_monate + " Monate</small>" : "") + "</td><td>" + K.status(f.status, ST) + "</td>" +
      '<td class="r knoepfe-zelle">' + (f.status === "erledigt" ? (f.nachweis ? '<button class="btn btn-outline klein" data-a="fristNachweis" data-id="' + f.id + '">Nachweis</button>' : "") :
        (f.status === "offen" ? '<button class="btn btn-outline klein" data-a="fristAnfrage" data-id="' + f.id + '">Fachbetrieb anfragen</button><button class="btn btn-outline klein" data-a="fristBeauftragt" data-id="' + f.id + '">Beauftragt</button>' : "") + '<button class="btn btn-signal klein" data-a="fristErledigt" data-id="' + f.id + '">Erledigt</button>') +
      (f.grundlage === "eigen" && f.status !== "erledigt" ? '<button class="mini" data-a="fristBearb" data-id="' + f.id + '" aria-label="Frist bearbeiten">✎</button>' : "") + "</td></tr>";
  }
  var fristTabelle = function (l, om, mitObjekt) { return '<div class="tabelle"><table class="fristen"><thead><tr><th>Fällig</th>' + (mitObjekt ? "<th>Objekt</th>" : "") + "<th>Frist</th><th>Status</th><th></th></tr></thead><tbody>" + l.map(function (f) { return fristZeile(f, om, mitObjekt); }).join("") + "</tbody></table></div>"; };
  // „Jetzt kümmern“: je Frist eine Karte mit genau einem Hauptknopf passend zum Status.
  // „Beauftragt“, „Erledigt“ und ✎ stehen unter „Mehr …“. Objekt und Frist stehen groß.
  function fristKarte(f, om) {
    var l = K.fristLage(f), o = om[f.objekt_id] || {};
    var primaer = f.status === "offen" ? '<button class="btn btn-signal klein" data-a="fristAnfrage" data-id="' + f.id + '">Fachbetrieb anfragen</button>'
      : '<button class="btn btn-signal klein" data-a="fristErledigt" data-id="' + f.id + '">Erledigt melden</button>';
    var mehr = [];
    if (f.status !== "beauftragt") mehr.push('<button class="btn btn-outline klein" data-a="fristBeauftragt" data-id="' + f.id + '">Beauftragt</button>');
    if (f.status !== "erledigt") mehr.push('<button class="btn btn-outline klein" data-a="fristErledigt" data-id="' + f.id + '">Erledigt</button>');
    if (f.grundlage === "eigen") mehr.push('<button class="btn btn-outline klein" data-a="fristBearb" data-id="' + f.id + '">Frist bearbeiten</button>');
    var neben = [o.ort ? h(o.ort) : "", f.fachbetrieb ? "Fachbetrieb: " + h(f.fachbetrieb) : "", "fällig " + U.datum(f.faellig)].filter(Boolean).join(" · ");
    return '<article class="karte frist-karte' + (l.klasse === "rot" ? " faellig" : "") + '"><div class="frist-kopf"><a href="#/objekte/' + f.objekt_id + '"><b>' + h(o.name || "Objekt") + '</b><span>' + h(f.titel) + '</span></a><span class="pill ' + l.klasse + '">' + h(l.text) + "</span></div>" +
      '<p class="still">' + neben + "</p>" +
      '<div class="knoepfe links">' + primaer + (mehr.length ? K.mehrAktionen(mehr.join("")) : "") + "</div></article>";
  }
  var HINWEIS = '<p class="still klein-text">§ 60b: Heizkessel in Gebäuden ab 6 Wohnungen oder Einheiten. Eingebaut vor dem 01.10.2009: Prüfung bis 30.09.2027; ab dem 01.10.2009: innerhalb eines Jahres, nachdem die Heizung 15 Jahre alt ist. Optimierungen aus der Prüfung sind innerhalb eines Jahres umzusetzen. Stand November 2026, keine Rechtsberatung – im Einzelfall gelten Ausnahmen.</p>';

  /* ---------- Übersicht ---------- */
  var altUebersicht = V.uebersicht;
  V.uebersicht = async function (id, extra) {
    if (!K.istVerwaltung()) return altUebersicht(id, extra);
    var ob = await K.liste("objekte"), fr = await K.liste("fristen", { sortiere: "faellig.asc" }), om = {}; ob.forEach(function (o) { om[o.id] = o; });
    var offen = fr.filter(function (f) { return f.status !== "erledigt"; }), ueber = offen.filter(function (f) { return f.faellig < heute(); }), bald = offen.filter(function (f) { return f.faellig >= heute() && f.faellig <= U.plusTage(null, 90); });
    var p60 = offen.filter(function (f) { return f.grundlage === "60b"; });
    if (!ob.length) return K.kopf("Willkommen, " + K.ctx.betrieb.name, "Fristen für Ihre Objekte im Blick – angefangen mit der Heizungsprüfung nach § 60b.") +
      '<section class="karte"><h2>So starten Sie</h2><ol><li>Objekt anlegen (Adresse, Anzahl Wohnungen/Einheiten).</li><li>Heizung als Anlage erfassen (Art, Einbaujahr).</li><li>Kundario rechnet die Frist und erinnert Sie rechtzeitig.</li></ol><a class="btn btn-signal" href="#/objekte/neu">Erstes Objekt anlegen</a>' + HINWEIS + "</section>";
    return K.kopf("Übersicht", "Was bald fällig ist – und was schon überfällig ist.", '<a class="btn btn-outline" href="#/objekte/neu">Neues Objekt</a>') +
      '<div class="kpis"><div class="kpi k-blau"><span>Objekte</span><b data-zaehl>' + ob.length + '</b></div><div class="kpi k-rot"><span>Überfällig</span><b data-zaehl>' + ueber.length + '</b></div><div class="kpi k-orange"><span>In 90 Tagen fällig</span><b data-zaehl>' + bald.length + '</b></div><div class="kpi k-gruen"><span>Heizungsprüfungen offen</span><b data-zaehl>' + p60.length + "</b></div></div>" +
      (ueber.length || bald.length ? '<h2 class="ueb-zwischen">Jetzt kümmern</h2><div class="karten">' + ueber.concat(bald).map(function (f) { return fristKarte(f, om); }).join("") + "</div>" : '<section class="karte"><h2>Alles im grünen Bereich</h2><p>In den nächsten 90 Tagen ist nichts fällig.</p></section>') +
      '<section class="karte"><h2>Heizungsprüfung § 60b</h2>' + (p60.length ? "<p>" + p60.length + " Prüfung" + (p60.length === 1 ? "" : "en") + " offen, die nächste bis " + U.datum(p60[0].faellig) + '.</p><a class="btn btn-outline klein" href="#/fristen">Alle Fristen</a>' : "<p>Keine offene Heizungsprüfung.</p>") + HINWEIS + "</section>";
  };

  if (altUebersicht.danach) V.uebersicht.danach = function (id, extra) { if (!K.istVerwaltung()) return altUebersicht.danach(id, extra); };

  /* ---------- Objekte ---------- */
  V.objekte = async function (id) {
    if (id === "neu") { setTimeout(function () { K.aktion.objektNeu(); }, 0); id = null; history.replaceState(null, "", "#/objekte"); }
    if (id) return objektSeite(id);
    var ob = await K.liste("objekte", { sortiere: "name.asc" }), an = await K.liste("anlagen"), fr = await K.liste("fristen", { wo: { status: ["offen", "beauftragt"] }, sortiere: "faellig.asc" });
    return K.kopf("Objekte", "Ihre Gebäude mit Anlagen und Fristen.", '<button class="btn btn-signal" data-a="objektNeu">Neues Objekt</button>') +
      (ob.length ? '<div class="tabelle"><table><thead><tr><th>Objekt</th><th>Adresse</th><th>Einheiten</th><th>Anlagen</th><th>Nächste Frist</th></tr></thead><tbody>' + ob.map(function (o) {
        var n = fr.filter(function (f) { return f.objekt_id === o.id; })[0], l = n && K.fristLage(n);
        return '<tr data-link="#/objekte/' + o.id + '"><td><a href="#/objekte/' + o.id + '"><b>' + h(o.name) + "</b></a></td><td>" + h(adresse(o)) + "</td><td>" + o.einheiten + "</td><td>" + an.filter(function (a) { return a.objekt_id === o.id; }).length + "</td><td>" + (n ? U.datum(n.faellig) + ' <span class="pill ' + l.klasse + '">' + h(l.text) + "</span>" : "–") + "</td></tr>";
      }).join("") + "</tbody></table></div>" : K.leer("Noch keine Objekte.", '<button class="btn btn-signal" data-a="objektNeu">Erstes Objekt anlegen</button>'));
  };
  async function objektSeite(id) {
    var o = await DB.eins("objekte", id); if (!o) return K.leer("Objekt nicht gefunden.");
    var an = await K.liste("anlagen", { wo: { objekt_id: id }, sortiere: "created_at.asc" }), fr = await K.liste("fristen", { wo: { objekt_id: id }, sortiere: "faellig.asc" }), om = {}; om[o.id] = o;
    var meld = await K.liste("mieter_meldungen", { wo: { objekt_id: id }, sortiere: "created_at.desc" }).catch(function () { return []; });
    var fristIds = fr.map(function (f) { return f.id; });
    var nach = fristIds.length ? await K.liste("frist_nachweise", { wo: { frist_id: fristIds }, sortiere: "created_at.desc" }).catch(function () { return []; }) : [];
    var naechste = fr.filter(function (f) { return f.status !== "erledigt"; })[0], lage = naechste ? K.fristLage(naechste) : null;
    // Ein Hauptknopf: der nächste Schritt zur nächsten Frist.
    var primaer = naechste ? (naechste.status === "offen" ? '<button class="btn btn-signal" data-a="fristAnfrage" data-id="' + naechste.id + '">Fachbetrieb anfragen</button>' : '<button class="btn btn-signal" data-a="fristErledigt" data-id="' + naechste.id + '">Erledigt melden</button>')
      : '<button class="btn btn-signal" data-a="anlageNeu" data-id="' + id + '">Heizung erfassen</button>';
    var mehr = '<button class="btn btn-outline klein" data-a="objektBearb" data-id="' + id + '">Objekt bearbeiten</button><button class="btn btn-outline klein" data-a="qrAushang">QR-Aushang drucken</button>';
    var kopf = K.kopf(o.name, [adresse(o), o.einheiten + " Wohnungen/Einheiten", o.eigentuemer].filter(Boolean).join(" · ") +
      (naechste ? " · Nächste Frist: " + naechste.titel + ", " + U.datum(naechste.faellig) + (lage ? " (" + lage.text + ")" : "") : " · Keine offene Frist"),
      '<a class="btn btn-outline" href="#/objekte">Zurück</a>' + primaer + K.mehrAktionen(mehr));
    var abschnitt = function (titel, zusatz, inhalt, offen) {
      return '<details class="karte abschnitt"' + (offen ? " open" : "") + '><summary><h2>' + h(titel) + "</h2><small>" + h(zusatz) + "</small></summary>" + inhalt + "</details>";
    };
    var anlagen = (an.length ? '<div class="tabelle"><table class="anlagen"><thead><tr><th>Anlage</th><th>Einbau</th><th>Heizungsprüfung § 60b</th><th></th></tr></thead><tbody>' + an.map(function (a) {
      var r = K.frist60b(o, a);
      return "<tr><td><b>" + h(ART_NAME[a.art]) + "</b>" + (a.bezeichnung ? "<br><small>" + h(a.bezeichnung) + "</small>" : "") + (a.hersteller ? "<br><small>" + h(a.hersteller) + "</small>" : "") + "</td><td>" + (a.einbau_jahr ? (a.einbau_monat ? ("0" + a.einbau_monat).slice(-2) + "/" : "") + a.einbau_jahr : '<span class="pill warn">fehlt</span>') + "</td><td>" +
        (r.betroffen ? '<span class="pill ' + (r.faellig && r.faellig < heute() ? "rot" : "warn") + '">betroffen</span> ' : '<span class="pill aus">nicht betroffen</span> ') + "<small>" + h(r.grund) + "</small></td>" +
        '<td class="r"><button class="mini" data-a="anlageBearb" data-id="' + a.id + '" aria-label="Anlage bearbeiten">✎</button></td></tr>';
    }).join("") + '</tbody></table></div>' : "<p>Noch keine Anlage. Erfassen Sie die Heizung, dann rechnet Kundario die Frist.</p>") +
      '<div class="knoepfe links"><button class="btn btn-outline klein" data-a="anlageNeu" data-id="' + id + '">+ Anlage</button></div>';
    var fristen = (fr.length ? fristTabelle(fr, om, false) : "<p>Noch keine Fristen.</p>") +
      '<div class="knoepfe links"><button class="btn btn-outline klein" data-a="fristNeu" data-id="' + id + '">+ Eigene Frist</button></div><p class="still klein-text">Eigene Fristen (z. B. Wartung, Begehung) legen Sie mit eigenem Abstand an. Kundario behauptet dafür keine Rechtslage.</p>';
    var meldungen = (meld.length ? '<ul class="liste">' + meld.map(function (m) {
      return '<li><a href="#/meldungen/' + h(m.id) + '"><b>' + h(m.titel) + '</b></a> <small>' + h(U.relativ(m.created_at)) + (m.ort ? " · " + h(m.ort) : "") + " · " + (MELDUNGSSTATUS[m.status] || [m.status])[0] + "</small></li>";
    }).join("") + "</ul>" : '<p>Noch keine Meldung. Hängen Sie den QR-Aushang im Treppenhaus auf, dann melden Mieter direkt zu diesem Objekt.</p>') +
      '<div class="knoepfe links"><button class="btn btn-outline klein" data-a="qrAushang">QR-Aushang drucken</button> <a class="btn btn-outline klein" href="#/meldungen">Alle Meldungen</a></div>';
    var dokumente = (nach.length ? '<ul class="liste">' + nach.map(function (n) {
      return "<li><b>" + h(n.name || "Nachweis") + "</b> <small>" + h(U.datum(n.created_at)) + '</small> <button class="btn btn-outline klein" data-a="fristNachweis" data-id="' + h(n.frist_id) + '">Öffnen</button></li>';
    }).join("") + "</ul>" : "<p>Noch kein Nachweis. Prüfberichte und Fotos hängen an der Frist, wenn sie erledigt gemeldet wird.</p>");
    return kopf +
      abschnitt("Anlagen", an.length + (an.length === 1 ? " Anlage" : " Anlagen"), anlagen, true) +
      abschnitt("Fristen", fr.filter(function (f) { return f.status !== "erledigt"; }).length + " offen · " + fr.length + " gesamt", fristen, true) +
      abschnitt("Meldungen", String(meld.length), meldungen, false) +
      abschnitt("Dokumente", nach.length + (nach.length === 1 ? " Nachweis" : " Nachweise"), dokumente, false) +
      HINWEIS + await mieterQrKarte(o);
  }
  async function objektDialog(o) {
    o = o || { einheiten: "" };
    var r = await U.dialog(o.id ? "Objekt bearbeiten" : "Neues Objekt", '<div class="raster">' + U.feld("name", "Bezeichnung", o.name, { pflicht: true, ph: "z. B. Ringstraße 10" }) + U.feld("einheiten", "Wohnungen / Einheiten", o.einheiten, { typ: "number", pflicht: true }) +
      U.feld("strasse", "Straße", o.strasse) + U.feld("plz", "PLZ", o.plz) + U.feld("ort", "Ort", o.ort) + U.feld("eigentuemer", "Eigentümer / WEG", o.eigentuemer) + U.feld("notiz", "Notiz", o.notiz, { typ: "textarea", breit: true }) + "</div>",
      [{ wert: "", text: "Abbrechen" }].concat(o.id ? [{ wert: "weg", text: "Objekt löschen", gefahr: true }] : []).concat([{ wert: "ok", text: "Speichern", primaer: true }]));
    if (!r) return;
    if (r.wert === "weg") {
      if (!(await U.bestaetigen("Objekt mit allen Anlagen und Fristen löschen?", "Löschen", true))) return;
      for (var f of await K.liste("fristen", { wo: { objekt_id: o.id } })) await DB.loeschen("fristen", f.id);
      for (var a of await K.liste("anlagen", { wo: { objekt_id: o.id } })) await DB.loeschen("anlagen", a.id);
      await DB.loeschen("objekte", o.id); U.toast("Objekt gelöscht."); return K.go("objekte");
    }
    var d = r.daten, e = parseInt(d.einheiten, 10); if (!(e >= 1)) throw new Error("Bitte die Anzahl der Wohnungen oder Einheiten angeben (mindestens 1).");
    var obj = { name: d.name.trim(), einheiten: e, strasse: d.strasse || null, plz: d.plz || null, ort: d.ort || null, eigentuemer: d.eigentuemer || null, notiz: d.notiz || null };
    if (o.id) { await DB.aendern("objekte", o.id, obj); await K.fristen60bAbgleichen(o.id); K.neuLaden(); }
    else { var n = await K.neu("objekte", obj); U.toast("Objekt angelegt. Jetzt die Heizung erfassen."); K.go("objekte/" + n.id); }
  }
  K.aktion.objektNeu = function () { return objektDialog(); };
  K.aktion.objektBearb = async function (el) { return objektDialog(await DB.eins("objekte", el.dataset.id)); };

  /* ---------- Anlagen ---------- */
  async function anlageDialog(objektId, a) {
    a = a || { art: "heizkessel" };
    var jahr = new Date().getFullYear();
    var r = await U.dialog(a.id ? "Anlage bearbeiten" : "Neue Anlage", '<div class="raster">' + U.feld("art", "Art", a.art, { optionen: ARTEN, pflicht: true }) + U.feld("bezeichnung", "Bezeichnung", a.bezeichnung, { ph: "z. B. Gaskessel Keller" }) +
      U.feld("einbau_jahr", "Einbaujahr", a.einbau_jahr || "", { typ: "number", hilfe: "Steht auf dem Typenschild oder im Schornsteinfeger-Protokoll." }) + U.feld("einbau_monat", "Einbaumonat", a.einbau_monat || "", { optionen: [["", "unbekannt"]].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return [m, ("0" + m).slice(-2)]; })) }) +
      U.feld("hersteller", "Hersteller / Typ", a.hersteller) + U.feld("notiz", "Notiz", a.notiz, { typ: "textarea", breit: true }) + "</div>",
      [{ wert: "", text: "Abbrechen" }].concat(a.id ? [{ wert: "weg", text: "Anlage entfernen", gefahr: true }] : []).concat([{ wert: "ok", text: "Speichern", primaer: true }]));
    if (!r) return;
    if (r.wert === "weg") {
      if (!(await U.bestaetigen("Anlage entfernen? Offene Fristen dazu werden mit entfernt.", "Entfernen", true))) return;
      for (var f of await K.liste("fristen", { wo: { anlage_id: a.id } })) await DB.loeschen("fristen", f.id);
      await DB.loeschen("anlagen", a.id); return K.neuLaden();
    }
    var d = r.daten, j = d.einbau_jahr ? parseInt(d.einbau_jahr, 10) : null;
    if (j && (j < 1900 || j > jahr)) throw new Error("Bitte ein Einbaujahr zwischen 1900 und " + jahr + " eingeben.");
    var obj = { art: d.art, bezeichnung: d.bezeichnung || null, einbau_jahr: j, einbau_monat: d.einbau_monat ? parseInt(d.einbau_monat, 10) : null, hersteller: d.hersteller || null, notiz: d.notiz || null };
    if (a.id) await DB.aendern("anlagen", a.id, obj); else await K.neu("anlagen", Object.assign({ objekt_id: objektId }, obj));
    await K.fristen60bAbgleichen(objektId);
    var o = await DB.eins("objekte", objektId), res = K.frist60b(o, obj);
    U.toast(res.betroffen && res.faellig ? "Gespeichert. Heizungsprüfung bis " + U.datum(res.faellig) + " eingetragen." : "Gespeichert. " + res.grund); K.neuLaden();
  }
  K.aktion.anlageNeu = function (el) { return anlageDialog(el.dataset.id); };
  K.aktion.anlageBearb = async function (el) { var a = await DB.eins("anlagen", el.dataset.id); return anlageDialog(a.objekt_id, a); };

  /* ---------- Fristen ---------- */
  V.fristen = async function (filter) {
    filter = filter || "offen";
    var wo = filter === "alle" ? {} : filter === "offen" ? { status: ["offen", "beauftragt"] } : { status: filter };
    var l = await K.liste("fristen", { wo: wo, sortiere: filter === "erledigt" ? "erledigt_am.desc" : "faellig.asc" }), om = await objektMap();
    var tab = function (k, t) { return '<a href="#/fristen/' + k + '" aria-pressed="' + (k === filter) + '">' + t + "</a>"; };
    return K.kopf("Fristen", "Alle Prüf- und Wartungsfristen Ihrer Objekte.", '<button class="btn btn-signal" data-a="fristenListe">Liste für die Versammlung</button>') + '<nav class="tabs">' + tab("offen", "Offen") + tab("beauftragt", "Beauftragt") + tab("erledigt", "Erledigt") + tab("alle", "Alle") + "</nav>" +
      (l.length ? fristTabelle(l, om, true) : K.leer(filter === "offen" ? "Keine offenen Fristen." : "Nichts in dieser Ansicht.")) + HINWEIS;
  };
  async function fristDialog(objektId, f) {
    f = f || { faellig: U.plusTage(null, 30) };
    var r = await U.dialog(f.id ? "Frist bearbeiten" : "Eigene Frist", '<div class="raster">' + U.feld("titel", "Was ist zu tun?", f.titel, { pflicht: true, ph: "z. B. Rauchwarnmelder prüfen lassen" }) + U.feld("faellig", "Fällig am", f.faellig, { typ: "date", pflicht: true }) +
      U.feld("intervall_monate", "Wiederholen alle … Monate (leer = einmalig)", f.intervall_monate || "", { typ: "number" }) + U.feld("notiz", "Notiz", f.notiz, { typ: "textarea", breit: true }) + "</div>",
      [{ wert: "", text: "Abbrechen" }].concat(f.id ? [{ wert: "weg", text: "Frist löschen", gefahr: true }] : []).concat([{ wert: "ok", text: "Speichern", primaer: true }]));
    if (!r) return;
    if (r.wert === "weg") { await DB.loeschen("fristen", f.id); return K.neuLaden(); }
    var d = r.daten, iv = d.intervall_monate ? parseInt(d.intervall_monate, 10) : null; if (iv != null && !(iv >= 1 && iv <= 240)) throw new Error("Abstand bitte zwischen 1 und 240 Monaten.");
    var obj = { titel: d.titel.trim(), faellig: d.faellig, intervall_monate: iv, notiz: d.notiz || null };
    if (f.id) await DB.aendern("fristen", f.id, obj); else await K.neu("fristen", Object.assign({ objekt_id: objektId, grundlage: "eigen", status: "offen" }, obj));
    K.neuLaden();
  }
  K.aktion.fristNeu = function (el) { return fristDialog(el.dataset.id); };
  K.aktion.fristBearb = async function (el) { var f = await DB.eins("fristen", el.dataset.id); return fristDialog(f.objekt_id, f); };
  // Fristenliste für die Eigentümerversammlung: je Objekt, sortiert nach Fälligkeit,
  // mit Status, Nachweis und Fachbetrieb. Drucken oder als PDF speichern.
  K.fristenListeDrucken = async function () {
    var fr = await K.liste("fristen", { sortiere: "faellig.asc" }), ob = await K.liste("objekte", { sortiere: "name.asc" });
    if (!fr.length) throw new Error("Es gibt noch keine Fristen.");
    var ids = fr.map(function (f) { return f.id; });
    var nach = ids.length ? await K.liste("frist_nachweise", { wo: { frist_id: ids } }).catch(function () { return []; }) : [];
    var hatNachweis = {}; nach.forEach(function (n) { hatNachweis[n.frist_id] = 1; });
    var zeilen = [], kopfZeile = '<tr><td><b>Fällig</b></td><td><b>Frist</b></td><td><b>Status</b></td><td><b>Nachweis</b></td><td><b>Fachbetrieb</b></td></tr>';
    ob.forEach(function (o) {
      var l = fr.filter(function (f) { return f.objekt_id === o.id; });
      if (!l.length) return;
      zeilen.push('<tr class="d-titel"><td colspan="5">' + h(o.name) + (adresse(o) ? " · " + h(adresse(o)) : "") + "</td></tr>");
      l.forEach(function (f) {
        zeilen.push("<tr><td>" + U.datum(f.faellig) + "</td><td>" + h(f.titel) + "</td><td>" + h((ST[f.status] || [f.status])[0]) + "</td><td>" + (hatNachweis[f.id] || f.nachweis ? "ja" : "nein") + "</td><td>" + h(f.fachbetrieb || "") + "</td></tr>");
      });
    });
    U.drucken(U.dokument({ betrieb: K.ctx.betrieb, titelArt: "Fristenliste", nr: "Stand " + U.datum(new Date()),
      meta: [["Objekte", String(ob.length)], ["Fristen", String(fr.length)], ["Erstellt von", K.ctx.ich.name]],
      zusatz: '<table class="d-pos"><tbody>' + kopfZeile + zeilen.join("") + "</tbody></table>",
      schluss: "Liste für die Eigentümerversammlung. Kundario rechnet die Fristen aus den erfassten Anlagen; im Einzelfall gelten Ausnahmen. Keine Rechtsberatung." }), "Fristenliste");
  };
  K.aktion.fristenListe = function () { return K.fristenListeDrucken(); };
  K.aktion.fristBeauftragt = async function (el) {
    var f = await DB.eins("fristen", el.dataset.id);
    var r = await U.dialog("Fachbetrieb beauftragt", U.feld("fachbetrieb", "Welcher Fachbetrieb?", f.fachbetrieb, { pflicht: true, ph: "z. B. Heizungsbau Muster" }) + U.feld("notiz", "Termin / Notiz", f.notiz, { typ: "textarea" }));
    if (!r) return; await DB.aendern("fristen", f.id, { status: "beauftragt", fachbetrieb: r.daten.fachbetrieb.trim(), notiz: r.daten.notiz || null }); U.toast("Als beauftragt markiert."); K.neuLaden();
  };
  K.aktion.fristErledigt = async function (el) {
    var f = await DB.eins("fristen", el.dataset.id);
    var r = await U.dialog("Frist erledigt", U.feld("erledigt_am", "Erledigt am", heute(), { typ: "date", pflicht: true }) + '<p><label>Nachweis (Prüfbericht, Foto oder PDF, optional)<br><input type="file" name="datei" accept="image/*,application/pdf"></label></p>' +
      (f.grundlage === "60b" ? '<p class="still">Optimierungen aus der Prüfung sind innerhalb eines Jahres umzusetzen. Legen Sie dafür bei Bedarf eine eigene Frist an.</p>' : "") + (f.intervall_monate ? "<p>Kundario legt danach die nächste Frist in " + f.intervall_monate + " Monaten an.</p>" : ""));
    if (!r) return;
    var d = r.daten; if (d.erledigt_am > heute()) throw new Error("Das Datum liegt in der Zukunft.");
    var inp = document.querySelector("dialog input[name=datei]"), datei = inp && inp.files && inp.files[0], pfad = null, dname = null;
    if (datei) {
      if (datei.size > 15e6) throw new Error("Die Datei ist zu groß (höchstens 15 MB).");
      if (/^image\//.test(datei.type) && K.bildVerkleinern) datei = await K.bildVerkleinern(datei);
      dname = String(datei.name || "Nachweis").slice(0, 120);
      pfad = K.bid() + "/fristen/" + f.id + "/" + Date.now() + "-" + String(datei.name || "nachweis").replace(/[^\w.\-]/g, "_").slice(-60);
      await DB.datei.hoch(pfad, datei);
    }
    // Erledigen und Wiedervorlage macht die Datenbank in einem Schritt (Migration 016)
    var e = await DB.rpc("frist_erledigen", { p_frist: f.id, p_datum: d.erledigt_am, p_nachweis: dname });
    if (pfad) await K.neu("frist_nachweise", { frist_id: f.id, name: dname, pfad: pfad, typ: datei.type || null, groesse: datei.size || null }).catch(function (e) { U.toast("Der Nachweis ist an der Frist vermerkt, konnte aber nicht in die Dokumentenliste übernommen werden: " + ((e && e.message) || e), "fehler"); });
    U.toast(e && e.naechste ? "Erledigt. Nächste Frist angelegt." : "Erledigt."); K.neuLaden();
  };
  K.aktion.fristNachweis = async function (el) {
    var f = await DB.eins("fristen", el.dataset.id); if (!f) throw new Error("Frist nicht gefunden.");
    var n = await K.liste("frist_nachweise", { wo: { frist_id: f.id }, sortiere: "created_at.desc" }).catch(function () { return []; });
    var u = n.length ? await DB.datei.link(n[0].pfad) : (f.nachweis && await DB.datei.link(f.nachweis));
    if (!u) throw new Error("Nachweis nicht gefunden.");
    var w = window.open(); if (w) { w.opener = null; w.location = u; } else location.href = u;
  };

  /* ---------- Mieter-Meldung per QR ---------- */
  function schemaFehlt(e) { return /schema cache|does not exist|not found|42703|42P01/i.test(String(e && e.message || e)); }
  function meldungUpdateHinweis() { return '<section class="karte hinweis-box"><h2>Mieter-Meldung per QR</h2><p>Bitte zuerst Supabase-Update 021 einspielen. Bis dahin bleibt diese Funktion ausgeschaltet.</p><a href="../supabase/Kundario_Update_021.sql" target="_blank" rel="noopener">SQL-Update 021 öffnen</a></section>'; }
  function qrSvg(link) {
    if (!window.qrcode) return "";
    for (var v = 1; v <= 10; v++) { try { var q = window.qrcode(v, "M"); q.addData(link, "Byte"); q.make(); return q.createSvgTag({ cellSize: 4, margin: 12, scalable: true, alt: "QR-Code für Mieter-Meldung", title: "Mieter-Meldung" }); } catch (e) { /* nächste QR-Version */ } }
    return "";
  }
  // A4-Aushang: großer QR-Code, kurzer Text, Objektadresse und Kontakt der Verwaltung.
  // Fertig für A4: drucken oder im Druckdialog „Als PDF speichern“ wählen.
  K.qrAushangDrucken = async function (o) {
    if (!o) throw new Error("Bitte ein Objekt wählen.");
    if (!String(o.mieter_melde_token || "")) throw new Error("Für dieses Objekt fehlt der Melde-Link. Bitte Supabase-Update 021 einspielen.");
    var svg = qrSvg(K.portalLink("mieter", o.mieter_melde_token));
    if (!svg) throw new Error("QR-Code konnte nicht erzeugt werden.");
    var b = K.ctx.betrieb, kontakt = [b.name, b.telefon].filter(Boolean).join(" · ");
    U.drucken('<div class="qr-aushang"><h1>Schaden melden</h1><p class="qa-unter">ohne App, ohne Anmeldung</p>' + svg +
      '<p class="qa-adresse">' + h(o.name || "") + (adresse(o) ? "<br>" + h(adresse(o)) : "") + '</p>' +
      '<p class="qa-so">QR-Code mit der Handykamera scannen, das Anliegen kurz beschreiben und absenden. Die Verwaltung erhält die Meldung sofort.</p>' +
      (kontakt ? '<p class="qa-fuss">Fragen? ' + h(kontakt) + "</p>" : "") + "</div>", "QR-Aushang " + (o.name || ""));
  };
  K.aktion.qrAushang = async function () {
    var ob = await K.liste("objekte", { sortiere: "name.asc" });
    if (!ob.length) { if (await U.bestaetigen("Für den Aushang fehlt noch ein Objekt. Jetzt das erste Objekt anlegen?", "Objekt anlegen")) K.go("objekte/neu"); return; }
    var r = await U.dialog("QR-Aushang drucken", U.feld("objekt", "Objekt", ob[0].id, { optionen: ob.map(function (o) { return [o.id, o.name]; }) }) +
      '<p class="still">Ein A4-Blatt je Objekt: großer QR-Code, kurzer Text und Adresse. Aufhängen im Treppenhaus oder im Hausflur.</p>',
      [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "Drucken", primaer: true }]);
    if (!r) return;
    var o = ob.filter(function (x) { return x.id === r.daten.objekt; })[0];
    await K.qrAushangDrucken(o);
  };
  async function mieterQrKarte(o) {
    try { await K.liste("objekte", { select: "id,mieter_melde_token", limit: 1 }); }
    catch (e) { if (schemaFehlt(e)) return meldungUpdateHinweis(); throw e; }
    var token = String(o.mieter_melde_token || ""); if (!token) return meldungUpdateHinweis();
    var link = K.portalLink("mieter", token), svg = qrSvg(link);
    return '<section class="karte"><h2>Mieter-Meldung per QR</h2><p>Der QR-Code öffnet ein Formular für dieses Objekt. Der Link ist öffentlich; wer ihn hat, kann eine Meldung senden.</p>' +
      (svg ? '<div class="mieter-qr">' + svg + "</div>" : '<p class="still">QR-Code konnte nicht erzeugt werden. Nutzen Sie den Link.</p>') +
      '<label class="fld"><span>Öffentlicher Melde-Link</span><input id="mieter-link" readonly value="' + h(link) + '"></label><div class="knoepfe links"><button class="btn btn-outline klein" data-a="mieterLinkKopieren">Link kopieren</button><button class="btn btn-outline klein" data-a="mieterTokenErneuern" data-id="' + h(o.id) + '">QR-Link erneuern</button></div><p class="still klein-text">Erneuern macht alle bisher gedruckten QR-Codes ungültig.</p></section>';
  }
  K.aktion.mieterLinkKopieren = async function () {    var feld = document.getElementById("mieter-link"); if (!feld) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(feld.value);
      else { feld.focus(); feld.select(); if (!document.execCommand("copy")) throw new Error("Kopieren nicht verfügbar."); }
      U.toast("Melde-Link kopiert.");
    } catch (e) { window.prompt("Melde-Link kopieren:", feld.value); }
  };
  K.aktion.mieterTokenErneuern = async function (el) {
    if (!(await U.bestaetigen("Neuen QR-Link erstellen? Der bisherige Link und alle damit gedruckten QR-Codes werden ungültig.", "QR-Link erneuern"))) return;
    await DB.rpc("mieter_melde_token_erneuern", { p_objekt: el.dataset.id }); U.toast("QR-Link erneuert."); K.neuLaden();
  };
  var MELDUNGSSTATUS = { neu: ["Neu", "warn"], in_arbeit: ["In Arbeit", "info"], erledigt: ["Erledigt", "ok"] };
  V.meldungen = async function (id) {
    try { await K.liste("mieter_meldungen", { select: "id", limit: 1 }); }
    catch (e) { if (schemaFehlt(e)) return K.kopf("Mieter-Meldungen") + meldungUpdateHinweis(); throw e; }
    if (id) {
      var m = await DB.eins("mieter_meldungen", id); if (!m) return K.leer("Meldung nicht gefunden.");
      var o = await DB.eins("objekte", m.objekt_id);
      return K.kopf(m.titel, [o && o.name, m.ort, U.datumZeit(m.created_at)].filter(Boolean).join(" · "), '<a class="btn btn-outline" href="#/meldungen">Zurück</a><button class="btn btn-signal" data-a="meldungWeitergeben" data-id="' + h(m.id) + '">An Fachbetrieb weitergeben</button>') +
        '<section class="karte"><p>' + h(m.beschreibung).replace(/\n/g, "<br>") + '</p><p>Status: ' + K.status(m.status, MELDUNGSSTATUS) + '</p><label class="fld"><span>Status ändern</span><select data-a-change="mieterMeldungStatus" data-id="' + h(m.id) + '">' + Object.keys(MELDUNGSSTATUS).map(function (s) { return '<option value="' + s + '"' + (s === m.status ? " selected" : "") + '>' + MELDUNGSSTATUS[s][0] + "</option>"; }).join("") + "</select></label><p class=\"still klein-text\">Es werden keine Mieternamen oder Kontaktdaten mit der Meldung gespeichert.</p></section>";
    }
    var l = await K.liste("mieter_meldungen", { sortiere: "created_at.desc", limit: 500 }), obj = {};
    (await K.liste("objekte", { select: "id,name" })).forEach(function (x) { obj[x.id] = x.name; });
    return K.kopf("Mieter-Meldungen", "Meldungen aus den öffentlichen QR-Formularen.") +
      (l.length ? '<div class="tabelle"><table><thead><tr><th>Eingegangen</th><th>Objekt</th><th>Meldung</th><th>Status</th><th></th></tr></thead><tbody>' + l.map(function (m) {
        return '<tr><td>' + U.datumZeit(m.created_at) + '</td><td>' + h(obj[m.objekt_id] || "Objekt") + '</td><td><a href="#/meldungen/' + h(m.id) + '"><b>' + h(m.titel) + '</b></a>' + (m.ort ? '<br><small>' + h(m.ort) + '</small>' : "") + '</td><td>' + K.status(m.status, MELDUNGSSTATUS) + '</td><td><a class="btn btn-outline klein" href="#/meldungen/' + h(m.id) + '">Öffnen</a></td></tr>';
      }).join("") + "</tbody></table></div>"
        : '<section class="karte"><h2>So melden Mieter einen Schaden</h2><ol class="liste schritte"><li><b>QR-Aushang drucken</b> – ein A4-Blatt je Objekt.</li><li><b>Aufhängen</b> im Treppenhaus oder im Hausflur.</li><li><b>Mieter scannt</b> den Code, beschreibt das Anliegen und sendet ab – ohne App und ohne Anmeldung.</li><li><b>Meldung landet hier</b>, mit Objekt, Ort und Zeitpunkt.</li></ol>' +
          '<p class="knoepfe links"><button class="btn btn-signal" data-a="qrAushang">QR-Aushang für ein Objekt drucken</button></p>' +
          '<p class="still klein-text">Es werden keine Mieternamen und keine Kontaktdaten gespeichert. Der Link ist öffentlich; wer ihn hat, kann eine Meldung senden. Mit „QR-Link erneuern“ im Objekt werden alte Aushänge ungültig.</p></section>');
  };
  // Mieter-Meldung mit einem Tipp an einen Fachbetrieb weitergeben: Nachricht fertig,
  // Versand über das E-Mail-Programm des Geräts – kein kostenpflichtiger Versand.
  K.aktion.meldungWeitergeben = async function (el) {
    var m = await DB.eins("mieter_meldungen", el.dataset.id); if (!m) throw new Error("Meldung nicht gefunden.");
    var o = m.objekt_id ? await DB.eins("objekte", m.objekt_id) : null, b = K.ctx.betrieb;
    var text = "Objekt: " + ((o && o.name) || "unbekannt") + (o && adresse(o) ? "\nAdresse: " + adresse(o) : "") + "\nMeldung: " + m.titel + "\nEingegangen am " + U.datumZeit(m.created_at) + (m.ort ? "\nOrt / Raum: " + m.ort : "") + "\n\n" + m.beschreibung + "\n\nBitte prüfen und uns kurz zurückmelden.\n" + b.name + (b.telefon ? " · " + b.telefon : "") + (b.email ? " · " + b.email : "");
    var r = await U.dialog("An Fachbetrieb weitergeben", '<p class="still">Die Nachricht öffnet sich in Ihrem E-Mail-Programm. Kundario versendet nichts selbst und berechnet dafür nichts.</p>' +
      U.feld("an", "E-Mail des Fachbetriebs", "", { typ: "email", pflicht: true, ph: "z. B. heizung@fachbetrieb.de" }) +
      U.feld("text", "Nachricht", text, { typ: "textarea", zeilen: 10, breit: true }),
      [{ wert: "", text: "Abbrechen" }, { wert: "kopie", text: "Text kopieren" }, { wert: "ok", text: "E-Mail-Programm öffnen", primaer: true }]);
    if (!r) return;
    if (r.wert === "kopie") await U.kopieren(r.daten.text);
    else U.mail(String(r.daten.an || "").trim(), "Meldung " + ((o && o.name) || "") + ": " + m.titel, r.daten.text);
    if (m.status === "neu") await DB.aendern("mieter_meldungen", m.id, { status: "in_arbeit", bearbeitet_at: new Date().toISOString() });
    U.toast(r.wert === "kopie" ? "Text kopiert." : "E-Mail vorbereitet."); K.neuLaden();
  };
  K.aktion.mieterMeldungStatus = async function (el) {    if (!Object.prototype.hasOwnProperty.call(MELDUNGSSTATUS, el.value)) throw new Error("Unbekannter Meldungsstatus.");
    await DB.aendern("mieter_meldungen", el.dataset.id, { status: el.value, bearbeitet_at: el.value === "neu" ? null : new Date().toISOString() });
    U.toast("Meldungsstatus gespeichert."); K.neuLaden();
  };
})();

/* Beispielobjekte für Hausverwaltungen (Testmodus und Einstieg): zeigen, wie Kundario Fristen nach § 60b selbst ausrechnet */
(function () {
  var DB = window.KDB;
  K.aktion.hvBeispiel = async function () {
    if (!(await U.bestaetigen("Drei Beispielobjekte mit Heizungen anlegen? Sie sind mit „Beispiel“ gekennzeichnet und lassen sich löschen.", "Anlegen"))) return;
    var l = [
      { o: { name: "Beispiel: Lindenstraße 5", strasse: "Lindenstraße 5", plz: "90402", ort: "Nürnberg", einheiten: 8, notiz: "Beispieldaten" }, a: { art: "heizkessel", bezeichnung: "Gaskessel Keller", einbau_jahr: 2004, einbau_monat: 5 } },
      { o: { name: "Beispiel: Am Anger 12", strasse: "Am Anger 12", plz: "91052", ort: "Erlangen", einheiten: 12, notiz: "Beispieldaten" }, a: { art: "heizkessel", bezeichnung: "Gas-Brennwert", einbau_jahr: 2011, einbau_monat: 3 } },
      { o: { name: "Beispiel: Gartenweg 3", strasse: "Gartenweg 3", plz: "90762", ort: "Fürth", einheiten: 4, notiz: "Beispieldaten" }, a: { art: "waermepumpe", bezeichnung: "Luft-Wasser-Wärmepumpe", einbau_jahr: 2021 } }
    ];
    for (var i = 0; i < l.length; i++) {
      var o = await K.neu("objekte", l[i].o); await K.neu("anlagen", Object.assign({ objekt_id: o.id }, l[i].a)); await K.fristen60bAbgleichen(o.id);
      if (i === 0) await K.neu("fristen", { objekt_id: o.id, grundlage: "eigen", status: "offen", titel: "Beispiel: Rauchwarnmelder prüfen lassen", faellig: U.plusTage(null, 21), intervall_monate: 12 });
    }
    U.toast("Beispielobjekte angelegt – die Fristen hat Kundario selbst berechnet."); K.go("uebersicht");
  };
  // Knopf auf der leeren Übersicht der Verwaltung
  var V = K.views, alt = V.uebersicht;
  V.uebersicht = async function (id, extra) {
    var html = await alt(id, extra);
    if (K.istVerwaltung() && html.indexOf('href="#/objekte/neu">Erstes Ob') > -1) html = html.replace(/(<a class="btn btn-signal" href="#\/objekte\/neu">Erstes Ob[^<]*<\/a>)/, '$1 <button class="btn btn-outline" data-a="hvBeispiel">Beispielobjekte ansehen</button>');
    if (K.istVerwaltung()) html = html.replace('<div class="kpi k-rot"><span>Überfällig</span><b data-zaehl>0</b>', '<div class="kpi"><span>Überfällig</span><b data-zaehl>0</b>');
    return html;
  };
  if (alt.danach) V.uebersicht.danach = alt.danach;
})();
