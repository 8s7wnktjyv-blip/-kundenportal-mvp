/* Kundario – Startassistent in 3 Schritten (Ü7): Betriebsart, Name/Adresse, erstes Angebot aus Vorlage.
   Danach ist der Betrieb einsatzbereit: Paket Start, seltene Funktionen ausgeblendet (nicht gelöscht),
   das erste Angebot liegt als Entwurf bereit (docs/ENTSCHEIDUNGEN.md E-086). */
(function () {
  "use strict";
  var V = K.views, h = U.h, DB = window.KDB;

  function stand() {
    var k = ((K.ctx.betrieb || {}).kalkulation) || {};
    return k.startassistent && typeof k.startassistent === "object" ? k.startassistent : {};
  }
  K.startOffen = async function () {
    if (!K.ctx.betrieb || !K.ctx.ich || K.ctx.ich.rolle !== "gf") return false;
    if (stand().fertig) return false;
    try {
      var l = await K.liste("kunden", { limit: 1 }); if (l.length) return false;
      var a = await K.liste("anfragen", { limit: 1 }); if (a.length) return false;
    } catch (e) { return false; }
    return true;
  };

  function schrittJetzt(schritt) { var s = parseInt(schritt, 10); return s === 2 || s === 3 ? s : 1; }

  async function seite(schritt) {
    var b = K.ctx.betrieb || {}, st = stand(), nr = schrittJetzt(schritt), hv = b.gewerk === "Hausverwaltung";
    var schritte = [["Betriebsart", "Was für ein Betrieb sind Sie?"], ["Name und Adresse", "Wie heißt der Betrieb, wo ist er?"], ["Erstes Angebot", "Eine Vorlage – fertig zum Ausfüllen"]];
    var oben = '<nav class="ber-schritte" aria-label="Schritte">' + schritte.map(function (x, i) { return '<span class="' + (i + 1 < nr ? "fertig" : i + 1 === nr ? "jetzt" : "") + '"><b>' + (i + 1) + "</b> " + h(x[0]) + "</span>"; }).join("") + "</nav>";
    var inhalt = "";
    if (nr === 1) inhalt = '<form class="karte formular" data-f="startassistent" data-schritt="1"><h2>Betriebsart</h2><p>Danach richtet sich, welche Bereiche Sie sehen. Wechseln lässt sich das später jederzeit.</p><div class="raster">' +
      U.feld("art", "Mein Betrieb ist", hv ? "hausverwaltung" : "handwerk", { optionen: [["handwerk", "Handwerksbetrieb"], ["hausverwaltung", "Hausverwaltung (Fristen-Service)"]] }) + "</div>" +
      '<div class="knoepfe"><a class="btn btn-outline" href="#/uebersicht">Später</a><button class="btn btn-signal" type="submit">Weiter</button></div></form>';
    if (nr === 2) inhalt = '<form class="karte formular" data-f="startassistent" data-schritt="2"><h2>Name und Adresse</h2><p>Diese Angaben stehen auf jedem Angebot und jeder Rechnung.</p><div class="raster">' +
      U.feld("name", "Name des Betriebs bzw. der Verwaltung", b.name || "", { pflicht: true }) + U.feld("inhaber", "Inhaber", b.inhaber || "") +
      U.feld("strasse", "Straße und Nr.", b.strasse || "") + U.feld("plz", "PLZ", b.plz || "") + U.feld("ort", "Ort", b.ort || "") + "</div>" +
      '<div class="knoepfe"><a class="btn btn-outline" href="#/startassistent">Zurück</a><button class="btn btn-signal" type="submit">Weiter</button></div></form>';
    if (nr === 3) {
      var gw = hv ? "Hausverwaltung" : (b.gewerk || "");
      var vorlagen = window.K.startpaketVorlagen ? K.startpaketVorlagen(gw) : [];
      inhalt = '<form class="karte formular" data-f="startassistent" data-schritt="3"><h2>Erstes Angebot</h2><p>Eine Vorlage aus Ihrem Gewerk – mit einem Tipp als Entwurf angelegt. Die Preise tragen Sie danach ein.</p>' +
        U.feld("vorlage", "Vorlage", "0", { optionen: vorlagen.map(function (v, i) { return [String(i), v.titel + " (" + v.positionen.length + " Positionen)"]; }).concat([["leer", "Ohne Vorlage (leeres Angebot)"]]) }) +
        '<div class="knoepfe"><a class="btn btn-outline" href="#/startassistent/2">Zurück</a><button class="btn btn-signal" type="submit">Betrieb fertig einrichten</button></div></form>';
    }
    var knoepfe = '<a class="btn btn-outline" href="#/uebersicht">Zurück zur Übersicht</a>';
    return K.kopf("Startassistent", "Drei Schritte, dann läuft Ihr Betrieb: " + h(schritte[nr - 1][1]), knoepfe) + oben + inhalt;
  }
  V.startassistent = function (schritt) { return seite(schritt); };

  function bereicheAus() {
    var aus = {};
    (K.SELTEN || []).forEach(function (f) { aus[f.id] = false; });
    return aus;
  }
  async function fertig() {
    var b = K.ctx.betrieb || {}, k = b.kalkulation || {}, st = standalone();
    K.ctx.betrieb = await DB.aendern("betriebe", K.bid(), { paket: "start", kalkulation: Object.assign({}, k, { bereiche: bereicheAus(), startassistent: st }) });
  }
  function standalone() { var s = stand(); return { fertig: true, am: new Date().toISOString(), art: s.art || "handwerk" }; }

  K.formular.startassistent = async function (d, f) {
    var nr = parseInt(f.dataset.schritt, 10) || 1, b = K.ctx.betrieb || {}, k = b.kalkulation || {}, st = Object.assign({}, stand());
    if (nr === 1) {
      st.art = d.art === "hausverwaltung" ? "hausverwaltung" : "handwerk";
      var patch = { kalkulation: Object.assign({}, k, { startassistent: st }) };
      if (st.art === "hausverwaltung") patch.gewerk = "Hausverwaltung";
      K.ctx.betrieb = await DB.aendern("betriebe", K.bid(), patch);
      K.go("startassistent/2"); return;
    }
    if (nr === 2) {
      if (!String(d.name || "").trim()) throw new Error("Bitte den Namen des Betriebs eingeben.");
      K.ctx.betrieb = await DB.aendern("betriebe", K.bid(), { name: d.name.trim(), inhaber: d.inhaber || null, strasse: d.strasse || null, plz: d.plz || null, ort: d.ort || null, kalkulation: Object.assign({}, k, { startassistent: st }) });
      K.go("startassistent/3"); return;
    }
    var hv = (K.ctx.betrieb || {}).gewerk === "Hausverwaltung", gw = hv ? "Hausverwaltung" : ((K.ctx.betrieb || {}).gewerk || "");
    var vorlagen = window.K.startpaketVorlagen ? K.startpaketVorlagen(gw) : [], v = vorlagen[parseInt(d.vorlage, 10)] || null;
    await fertig();
    var an = await K.neu("angebote", { nr: await K.nr("AN"), kunde_id: null, titel: v ? v.titel : gw + ": Erstes Angebot", mwst: K.mwst(), einleitung: v ? v.einleitung : "vielen Dank für Ihre Anfrage. Gerne bieten wir Ihnen folgende Leistungen an:", positionen: v ? v.positionen : [{ id: U.uuid(), typ: "pos", text: "", menge: 1, einheit: "Stk.", preis: 0 }] });
    await K.verlauf("angebot", an.id, "Mit dem Startassistenten angelegt");
    U.toast(v ? "Betrieb eingerichtet – Angebot „" + v.titel + "“ liegt als Entwurf bereit." : "Betrieb eingerichtet – das erste Angebot liegt als Entwurf bereit.");
    K.go("angebote/" + an.id);
    if (K.rahmenNeu) K.rahmenNeu();   // ausgeblendete Bereiche verschwinden sofort aus dem Menü
  };

  // Karte auf der Übersicht, solange der Assistent offen ist
  var alt = V.uebersicht.danach;
  V.uebersicht.danach = async function (id, extra) {
    if (alt) await alt(id, extra);
    if (!(await K.startOffen())) return;
    var m = document.getElementById("inhalt"); if (!m || document.getElementById("start-assistent")) return;
    var kopf = m.querySelector(".seite-kopf"); if (!kopf) return;
    kopf.insertAdjacentHTML("afterend", '<section class="karte start-assistent" id="start-assistent"><h2>In 3 Schritten einsatzbereit</h2>' +
      '<p>Betriebsart, Name und Adresse, erstes Angebot aus einer Vorlage. Danach ist alles eingerichtet – und Sie sehen nur die Bereiche, die Sie brauchen.</p>' +
      '<ol class="liste"><li><b>Betriebsart</b> – Handwerk oder Hausverwaltung</li><li><b>Name und Adresse</b> – steht auf jedem Angebot</li><li><b>Erstes Angebot</b> – eine Vorlage für Ihr Gewerk</li></ol>' +
      '<a class="btn btn-outline" href="#/startassistent">Startassistent öffnen</a></section>');
  };
})();
