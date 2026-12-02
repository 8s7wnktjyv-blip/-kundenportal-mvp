/* Kundario – Bereiche (Ü1/Ü3): Betriebsart, seltene Funktionen mit Schalter, Paket Start/Pro (P2).
   Grundsatz: Ein Betrieb sieht nur, was er nutzt. Ausgeblendet ist nicht gelöscht.
   Voreinstellung: alles sichtbar – der Startassistent blendet beim neuen Betrieb die
   seltenen Funktionen aus (Entscheidung E-086 in docs/ENTSCHEIDUNGEN.md). */
(function () {
  "use strict";
  var V = K.views, h = U.h, DB = window.KDB;

  // Selten genutzte Funktionen: je ein Schalter mit einem Satz Erklärung.
  K.SELTEN = [
    { id: "lager", titel: "Lager", views: ["lager"], satz: "Bestand, Wareneingang und Barcode-Scan – nötig, wenn Sie Material selbst vorhalten." },
    { id: "plantafel", titel: "Plantafel", views: ["plantafel"], satz: "Wer wann auf welcher Baustelle ist – sinnvoll ab mehreren Kolonnen." },
    { id: "gaeb", titel: "GAEB (Ausschreibungen)", views: [], satz: "Ausschreibungen einlesen und abgeben – nur bei öffentlichen Auftraggebern üblich." },
    { id: "datanorm", titel: "Datanorm", views: [], satz: "Artikeldateien von Großhändlern einlesen – nur mit eigenem Katalog nötig." },
    { id: "bankabgleich", titel: "Bankabgleich", views: [], satz: "Kontoauszug hochladen und Zahlungen zuordnen – ohne Bankanbindung." },
    { id: "automatisierung", titel: "Automatisierung (Abläufe)", views: ["ablaeufe"], satz: "Erinnerungen und Abläufe laufen lassen – erst wenn die Handgriffe sitzen." }
  ];
  var PRO = { lager: true, plantafel: true, gaeb: true, datanorm: true, bankabgleich: true, automatisierung: true };

  /* ---------- Zustand ---------- */
  function merker() {   // null = noch nie entschieden → alles sichtbar
    var k = ((K.ctx.betrieb || {}).kalkulation) || {};
    return k.bereiche && typeof k.bereiche === "object" ? k.bereiche : null;
  }
  K.paket = function () { return (K.ctx.betrieb || {}).paket === "start" ? "start" : "pro"; };
  K.paketName = function () { return K.paket() === "start" ? "Start" : "Pro"; };
  K.bereichAn = function (id) { var m = merker(); return !m || m[id] !== false; };
  K.bereichPro = function (id) { return !!PRO[id]; };

  // „In Pro enthalten“: Start sperrt Pro-Funktionen sichtbar, statt sie zu verstecken.
  K.proHinweis = function (view) {
    if (K.paket() !== "start") return "";
    var grund = null;
    K.SELTEN.forEach(function (f) { if (!grund && f.views.indexOf(view) > -1 && K.bereichAn(f.id)) grund = f; });
    if (!grund) return "";
    return '<div class="hinweis-band pro-band" id="pro-band"><span><b>In Pro enthalten:</b> ' + h(grund.titel) + " ist im Paket Pro freigeschaltet. In Start bleibt der Bereich gesperrt – Ihre Daten bleiben erhalten.</span><a class=\"btn btn-outline klein\" href=\"#/einstellungen/bereiche\">Bereiche ansehen</a></div>";
  };

  // Menü: nur was die Rolle darf UND was eingeschaltet ist.
  K.navDarf = function (view) {
    if (!K.darf(view)) return false;
    for (var i = 0; i < K.SELTEN.length; i++) {
      var f = K.SELTEN[i];
      if (f.views.indexOf(view) > -1 && !K.bereichAn(f.id)) return false;
    }
    return true;
  };

  /* ---------- Hinweise (Ü6) ---------- */
  K.hinweiseAn = function () { try { return localStorage.getItem("kundario-hinweise") !== "aus"; } catch (e) { return true; } };
  K.hinweiseSetzen = function (an) { try { localStorage.setItem("kundario-hinweise", an ? "an" : "aus"); } catch (e) { /* privat */ } };

  /* ---------- Einstellungen → Bereiche ---------- */
  K.bereicheHtml = function () {
    var hv = K.istVerwaltung();
    var zeile = function (f) {
      var an = K.bereichAn(f.id);
      return '<li class="bereich-zeile"><label class="chk"><input type="checkbox" data-a-change="bereich" data-f="' + f.id + '"' + (an ? " checked" : "") + "> <b>" + h(f.titel) + '</b><span class="pill">' + (PRO[f.id] ? (K.paket() === "start" ? "Pro" : "inklusive") : "inklusive") + "</span></label><p>" + h(f.satz) + "</p></li>";
    };
    return '<section class="karte"><h2>Bereiche</h2><p>Jeder Betrieb sieht nur, was er nutzt. Ein ausgeblendeter Bereich ist nicht gelöscht: Der Haken schaltet ihn jederzeit wieder ein, die Daten bleiben.</p>' +
      '<p class="still">Betriebsart: <b>' + h(hv ? "Hausverwaltung" : "Handwerk") + "</b> · Paket: <b>" + h(K.paketName()) + "</b></p>" +
      '<ul class="liste bereiche-liste">' + K.SELTEN.map(zeile).join("") + "</ul></section>" +
      '<section class="karte"><h2>Betriebsart</h2><p>Ein Handwerksbetrieb sieht Lager, Plantafel und Aufträge; eine Hausverwaltung Objekte, Fristen und Mieter-Meldungen. Die andere Seite bleibt ausgeblendet.</p><p class="still">Die Betriebsart legt die Geschäftsführung fest – beim Wechsel bleiben Objekte, Fristen und Meldungen erhalten.</p></section>' +
      '<section class="karte"><h2>Online bezahlen (vorbereitet)</h2><p>Ein Zahlungslink im Kundenportal ist vorbereitet und bleibt ausgeschaltet, bis Sie ihn freigeben. Anbieter und Gebühren stehen in <a href="../docs/ENTSCHEIDUNGEN.md" target="_blank" rel="noopener">docs/ENTSCHEIDUNGEN.md</a> (E-089).</p>' +
      U.feld("zahlungslink", "Zahlungslink im Kundenportal zeigen (nur wenn eine Rechnung einen Link hat)", !!zahlungAktiv(), { typ: "checkbox", attr: ' data-a-change="zahlungslink"' }) + "</section>" +
      '<section class="karte"><h2>Hinweise</h2><p>„So geht\'s“ erscheint beim ersten Besuch einer Seite, danach nicht mehr.</p>' +
      U.feld("hinweise", "Hinweise beim ersten Besuch zeigen", K.hinweiseAn(), { typ: "checkbox", attr: ' data-a-change="hinweise"' }) + "</section>";
  };

  K.aktion.bereich = async function (el) {
    var f = el.dataset.f, b = K.ctx.betrieb || {}, k = b.kalkulation || {}, m = Object.assign({}, k.bereiche || {});
    m[f] = !!el.checked;
    K.ctx.betrieb = await DB.aendern("betriebe", K.bid(), { kalkulation: Object.assign({}, k, { bereiche: m }) });
    U.toast(el.checked ? "Bereich eingeschaltet." : "Bereich ausgeblendet – die Daten bleiben.");
    if (K.rahmenNeu) K.rahmenNeu(); else K.neuLaden();
  };
  K.aktion.hinweise = function (el) { K.hinweiseSetzen(!!el.checked); U.toast(el.checked ? "Hinweise erscheinen wieder." : "Hinweise ausgeblendet."); };

  function zahlung() { return (((K.ctx.betrieb || {}).kalkulation) || {}).zahlungslink || {}; }
  function zahlungAktiv() { return zahlung().aktiv === true; }
  K.aktion.zahlungslink = async function (el) {
    var an = !!el.checked, b = K.ctx.betrieb || {}, k = b.kalkulation || {};
    K.ctx.betrieb = await DB.aendern("betriebe", K.bid(), { kalkulation: Object.assign({}, k, { zahlungslink: { aktiv: an } }) });
    // Die Freigabe gilt für die Rechnungen, die einen Zahlungslink haben – kein Link ohne Freigabe.
    var l = await K.liste("rechnungen").catch(function () { return []; }), n = 0;
    for (var i = 0; i < l.length; i++) {
      if (!l[i].zahlungslink) continue;
      if (an && l[i].zahlungslink_aktiv === true) continue;
      await DB.aendern("rechnungen", l[i].id, { zahlungslink_aktiv: an });
      n++;
    }
    U.toast(an ? "Zahlungslink freigegeben" + (n ? " (" + n + (n === 1 ? " Rechnung" : " Rechnungen") + ")" : "") + "." : "Zahlungslink gesperrt – kein Link im Kundenportal.");
    K.neuLaden();
  };

  /* ---------- Einbinden in Einstellungen ---------- */
  function bandEinsetzen() {
    var m = document.getElementById("inhalt"); if (!m) return;
    var band = K.proHinweis(K.aktView); if (!band || m.querySelector("#pro-band")) return;
    var kopf = m.querySelector(".seite-kopf"); if (!kopf) return;
    kopf.insertAdjacentHTML("afterend", band);
  }
  ["lager", "plantafel", "ablaeufe"].forEach(function (v) {
    if (!V[v]) return;
    var alt = V[v].danach;
    V[v].danach = async function (id, extra) { if (alt) await alt(id, extra); bandEinsetzen(); };
  });

  function weg(sel) { Array.prototype.forEach.call(document.querySelectorAll("#inhalt " + sel), function (e) { e.remove(); }); }
  if (V.katalog) { var altKat = V.katalog.danach; V.katalog.danach = async function (id, extra) { if (altKat) await altKat(id, extra); if (!K.bereichAn("datanorm")) weg("[data-a=datanorm]"); }; }
  if (V.angebote) { var altAng = V.angebote.danach; V.angebote.danach = async function (id, extra) { if (altAng) await altAng(id, extra); if (!K.bereichAn("gaeb")) { weg("[data-a=gaebImport]"); weg("[data-a=gaebExport]"); } }; }
  if (V.finanzen) { var altFin = V.finanzen.danach; if (altFin) V.finanzen.danach = async function (id, extra) { await altFin(id, extra); if (!K.bereichAn("bankabgleich")) weg("[data-a=kontoauszug]"); }; }

  // Anbindungen: ausgeblendete Verbindungen mit einem Satz und dem Weg zum Schalter nennen
  var altEinst = V.einstellungen.danach;
  V.einstellungen.danach = async function (id, extra) {
    if (altEinst) await altEinst(id, extra);
    if (id !== "anbindungen") return;
    var ziel = document.getElementById("anbindungen-liste"); if (!ziel || document.getElementById("bereiche-anbindungen")) return;
    var aus = K.SELTEN.filter(function (f) { return !f.views.length && !K.bereichAn(f.id); });
    if (!aus.length) return;
    ziel.insertAdjacentHTML("beforeend", '<section class="anbindung" id="bereiche-anbindungen"><h3>Ausgeschaltet</h3><p>Diese Anbindungen sind ausgeschaltet, damit die Liste kurz bleibt. Einschalten unter <a href="#/einstellungen/bereiche">Einstellungen → Bereiche</a> – die Daten bleiben.</p><ul class="liste">' + aus.map(function (f) { return "<li><b>" + h(f.titel) + "</b> – " + h(f.satz) + "</li>"; }).join("") + "</ul></section>");
  };
})();


/* ---------- Ein Hauptknopf (Ü5) ----------
   Geprüft wird je Ansicht: höchstens ein hervorgehobener Knopf oben (Kopfzeile)
   und höchstens einer im Inhalt, ohne Formulare. Karten und Zeilen (z. B. je Frist)
   haben ihren eigenen Hauptknopf – die Prüfung zählt deshalb je Karte.
   Die Regel steht in docs/BEGRIFFE.md. */
