/* Kundario – App-Rahmen: Anmeldung, Betrieb, Navigation, Seitenwechsel */
(function () {
  "use strict";
  var DB = window.KDB, h = U.h;
  var K = window.K = { views: {}, ctx: { user: null, betrieb: null, ich: null, team: [] } };
  /* E-Mail-Adresse, für die eine Bestätigungs-Mail unterwegs ist (für „erneut senden“) */
  var warten = "";
  var $ = function (s) { return document.querySelector(s); };

  var NAV = [
    ["Alltag", [["uebersicht", "Übersicht"], ["assistent", "Assistent"], ["anfragen", "Anfragen"], ["nachfassen", "Nachfassen"], ["kunden", "Kunden"], ["kalender", "Kalender"], ["suche", "Suche"]]],
    ["Baustelle", [["auftraege", "Aufträge"], ["plantafel", "Plantafel"], ["berichte", "Regieberichte"], ["bautagebuch", "Bautagesberichte"], ["maengel", "Mängel"], ["kolonnen", "Kolonnen"], ["zeiten", "Zeiterfassung"], ["protokolle", "Protokolle"], ["aufmass", "Aufmaß"], ["material", "Material"], ["lager", "Lager"], ["dokumente", "Dokumente"]]],
    ["Büro & Geld", [["angebote", "Angebote"], ["katalog", "Katalog"], ["bauteilpreise", "Bauteil-Preise"], ["vorlagen", "Vorlagen"], ["rechnungen", "Rechnungen"], ["belege", "Eingangsrechnungen"], ["finanzen", "Finanzen"], ["kasse", "Kassenbuch"], ["steuer", "Umsatzsteuer"], ["stundensatz", "Stundensatz"], ["wartungen", "Wartungsverträge"], ["ablaeufe", "Abläufe"], ["auswertungen", "Auswertungen"]]],
    ["Betrieb", [["einstellungen", "Einstellungen"]]],
    ["Hilfe", [["hilfe", "So geht's"]]]
  ];
  // „Einfach“: die 9 Bereiche, die ein Betrieb jeden Tag braucht. „Alle“ zeigt das ganze Menü. Wird je Browser gemerkt.
  var NAV_EINFACH = ["uebersicht", "anfragen", "kalender", "kunden", "angebote", "auftraege", "berichte", "rechnungen", "einstellungen", "hilfe"];
  var navModus = function (m) { try { if (m) localStorage.setItem("kundario-nav", m); else m = localStorage.getItem("kundario-nav"); } catch (e) {} m = m === "alle" ? "alle" : "einfach"; document.body.classList.toggle("nav-einfach", m === "einfach"); document.querySelectorAll("[data-navmodus]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.navmodus === m)); }); };
  K.navModus = navModus;
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-navmodus]"); if (b) navModus(b.dataset.navmodus); });
  // Hausverwaltung (Fristen-Service): eigenes, schlankes Menü
  var NAV_HV = [
    ["Verwaltung", [["uebersicht", "Übersicht"], ["objekte", "Objekte"], ["fristen", "Fristen"], ["meldungen", "Mieter-Meldungen"], ["dokumente", "Dokumente"]]],
    ["Verwaltung intern", [["team", "Team"], ["einstellungen", "Einstellungen"]]],
    ["Hilfe", [["hilfe", "So geht's"]]]
  ];
  var HV_VIEWS = ["uebersicht", "objekte", "fristen", "meldungen", "dokumente", "team", "einstellungen", "hilfe", "startassistent"];
  K.istVerwaltung = function () { return !!(K.ctx.betrieb && K.ctx.betrieb.gewerk === "Hausverwaltung"); };
  // Symbole für die untere Leiste (einfache Linien, passen sich der Schriftfarbe an)
  var ICON = {
    heute: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    post: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    auftrag: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    mikro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    euro: '<path d="M17 6a7 7 0 1 0 0 12M4 10h10M4 14h10"/>',
    kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    stift: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    uhr: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mehr: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    haus: '<path d="M4 21V9l8-5 8 5v12z"/><path d="M9 21v-6h6v6"/>'
  };
  var svg = function (n) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + "</svg>"; };
  var UNTEN = {
    gf: [["uebersicht", "Heute", "heute"], ["anfragen", "Anfragen", "post"], ["auftraege", "Aufträge", "auftrag"], ["kalender", "Kalender", "kalender"]],
    buero: [["uebersicht", "Heute", "heute"], ["anfragen", "Anfragen", "post"], ["rechnungen", "Rechnungen", "euro"]],
    aussen: [["uebersicht", "Heute", "heute"], ["anfragen", "Anfragen", "post"], ["kalender", "Kalender", "kalender"]],
    monteur: [["uebersicht", "Heute", "heute"], ["kalender", "Kalender", "kalender"], ["zeiten", "Zeit", "uhr"], ["berichte", "Bericht", "stift"]]
  };
  var RECHTE = {
    gf: null,
    buero: null,
    aussen: ["uebersicht", "assistent", "anfragen", "nachfassen", "kunden", "kalender", "suche", "auftraege", "plantafel", "berichte", "bautagebuch", "maengel", "zeiten", "protokolle", "aufmass", "material", "lager", "belege", "dokumente", "angebote", "katalog", "vorlagen", "wartungen"],
    monteur: ["uebersicht", "assistent", "kalender", "suche", "auftraege", "plantafel", "berichte", "bautagebuch", "maengel", "zeiten", "protokolle", "aufmass", "material", "lager", "belege", "dokumente", "kunden"]
  };
  /* Edition und Zusatzmodule: die Liste kommt aus der Datenbank (Tabelle funktionen),
     damit sie nur an einer Stelle gepflegt wird. null = noch nicht geladen → nichts
     sperren; maßgeblich bleibt ohnehin die Datenbank. */
  K.funktionen = null;
  K.hat = function (id) { return !K.funktionen || K.funktionen.indexOf(id) > -1; };
  var EDITION_VIEW = { nachfassen: "nachfassen", plantafel: "plantafel", ablaeufe: "automatisierungen" };
  K.editionGrund = function (view) { return EDITION_VIEW[view] && !K.hat(EDITION_VIEW[view]) ? { funktion: EDITION_VIEW[view] } : null; };
  K.ladeFunktionen = async function () { try { var f = await DB.rpc("meine_funktionen", {}); K.funktionen = Array.isArray(f) ? f : null; } catch (e) { K.funktionen = null; } };
  K.darf = function (view) { var r = K.ctx.ich && K.ctx.ich.rolle; if (!r) return false; if (view === "hilfe") return true; if (view === "startassistent") return r === "gf"; if (K.istVerwaltung() && HV_VIEWS.indexOf(view) < 0) return false; if (!K.istVerwaltung() && (view === "objekte" || view === "fristen")) return false; if (K.editionGrund(view)) return false; var l = RECHTE[r]; if (view === "bauteilpreise") return r === "gf"; if (view === "kolonnen") return r === "gf" || r === "buero"; if (view === "team") return r === "gf" || r === "buero"; if (view === "einstellungen") return r === "gf" || r === "buero"; return !l || l.indexOf(view) > -1; };
  K.rolleName = { gf: "Geschäftsführung", buero: "Büro", aussen: "Außendienst", monteur: "Montagekraft" };
  K.mitgliedName = function (id) { var m = K.ctx.team.filter(function (x) { return x.user_id === id; })[0]; return m ? m.name : ""; };

  /* ---------- Benachrichtigungs-Zähler an „Übersicht“/„Heute“ ----------
     Zeigt nur in der offenen App, wie viele dringende Punkte warten (Stufe
     „kritisch“ oder „heute“ aus K.heutePunkte, sonst neue Anfragen).
     Kein Push und keine E-Mail: Wer die App nicht öffnet, bekommt nichts. */
  var badgeLaeuft = null, badgeTimer = null, badgeStand = null, badgeBetrieb = null;
  var badgeHtml = function (name) { return '<span class="nav-badge" data-badge data-badge-name="' + h(name) + '" hidden aria-hidden="true"></span>'; };
  function badgeSetzen(n, betriebId) {
    badgeStand = n; badgeBetrieb = betriebId;
    /* Installierte App: dieselbe Zahl ans App-Symbol geben, wo der Browser
       das kann. Kein Push – aktualisiert wird beim Öffnen und im Minutentakt,
       solange die App offen ist. */
    try {
      if (navigator.setAppBadge && navigator.clearAppBadge) {
        var bp = n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge();
        if (bp && bp.catch) bp.catch(function () { /* Symbol-Badge ist Zusatz */ });
      }
    } catch (e) { /* Zusatz, nie blockieren */ }
    document.querySelectorAll("[data-badge]").forEach(function (b) {
      var a = b.closest("a"), name = b.getAttribute("data-badge-name") || "Heute";
      if (n > 0) {
        b.textContent = n > 99 ? "99+" : String(n); b.hidden = false;
        if (a) a.setAttribute("aria-label", name + ", " + n + (n === 1 ? " Punkt wartet" : " Punkte warten"));
      } else {
        b.textContent = ""; b.hidden = true;
        if (a) a.removeAttribute("aria-label");
      }
    });
  }
  async function badgeZaehlen() {
    if (typeof K.heutePunkte === "function") {
      try {
        var p = await K.heutePunkte();
        if (Array.isArray(p)) {
          var mitStufe = p.some(function (x) { return x && x.stufe; });
          return mitStufe ? p.filter(function (x) { return x && (x.stufe === "kritisch" || x.stufe === "heute"); }).length : p.length;
        }
      } catch (e) { /* unten mit neuen Anfragen weiterzählen */ }
    }
    if (!K.darf("anfragen")) return null;   // z. B. Montagekraft: kein Ersatz-Zähler, Badge bleibt aus
    var a = await K.liste("anfragen", { wo: { status: ["neu"] } });
    return Array.isArray(a) ? a.length : null;
  }
  function badgeAktualisieren() {
    if (!K.ctx.betrieb || !document.querySelector("[data-badge]")) return Promise.resolve();
    if (badgeLaeuft) return badgeLaeuft;   // gleichzeitige Aufrufe teilen sich eine Zählung – nie doppelt zählen
    var betriebId = K.ctx.betrieb.id;
    badgeLaeuft = badgeZaehlen().then(function (n) {
      if (n !== null && K.ctx.betrieb && K.ctx.betrieb.id === betriebId) badgeSetzen(n, betriebId);
    }).catch(function () { /* Zähler ist Zusatz: Bei einem Fehler bleibt der letzte Stand stehen, die App läuft weiter. */ })
      .then(function () { badgeLaeuft = null; });
    return badgeLaeuft;
  }
  K.badgeAktualisieren = badgeAktualisieren;
  function badgeTimerStarten() {
    if (badgeTimer) return;
    badgeTimer = setInterval(function () { if (document.visibilityState === "visible") badgeAktualisieren(); }, 60000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") badgeAktualisieren(); });
  }

  /* ---------- Hilfen für alle Bereiche ---------- */
  K.bid = function () { return K.ctx.betrieb.id; };
  K.mwst = function () { return K.ctx.betrieb.kleinunternehmer ? 0 : +K.ctx.betrieb.mwst; };
  K.reStandard = function () { var b = K.ctx.betrieb; return { mwst: K.mwst(), steuerfall: b.kleinunternehmer ? "kleinunternehmer" : "normal", skonto_prozent: b.skonto_prozent || null, skonto_tage: b.skonto_tage || null }; };
  K.liste = function (t, o) { o = o || {}; o.wo = Object.assign({ betrieb_id: K.bid() }, o.wo || {}); return DB.liste(t, o); };
  K.neu = function (t, obj) { return DB.neu(t, Object.assign({ betrieb_id: K.bid() }, obj)); };
  K.verlauf = function (typ, id, text) { return DB.neu("verlauf", { betrieb_id: K.bid(), bezug_typ: typ, bezug_id: id, text: text, user_id: K.ctx.user.id }).catch(function () { /* Verlauf darf nie blockieren */ }); };
  K.nr = function (art) { return DB.rpc("naechste_nr", { p_betrieb: K.bid(), p_art: art }); };
  K.go = function (pfad) { if (location.hash === "#/" + pfad) zeigen(); else location.hash = "#/" + pfad; };
  K.neuLaden = function () { zeigen(); };
  K.rahmenNeu = function () { rahmen(); zeigen(); };   // Menü neu aufbauen, z. B. nach dem Ein- oder Ausblenden von Bereichen
  K.kopf = function (titel, text, knoepfe) {
    return '<div class="seite-kopf"><div><h1>' + h(titel) + "</h1>" + (text ? "<p>" + h(text) + "</p>" : "") + "</div>" + (knoepfe ? '<div class="kopf-knoepfe">' + knoepfe + "</div>" : "") + "</div>";
  };
  K.mehrAktionen = function (inhalt) { return '<details class="mehr-aktionen"><summary class="btn btn-outline" aria-expanded="false">Mehr …</summary><div class="mehr-aktionen-menu" data-mehr-menu>' + inhalt + "</div></details>"; };
  document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.classList && d.classList.contains("mehr-aktionen")) { var s = d.querySelector("summary"); if (s) s.setAttribute("aria-expanded", String(d.open)); } }, true);
  K.leer = function (text, knopf) { return '<div class="leer"><span class="leer-ic" aria-hidden="true">' + svg("post") + '</span><p>' + h(text) + "</p>" + (knopf || '<a class="btn btn-signal" href="#/uebersicht">Zur Übersicht</a>') + "</div>"; };
  /* Fehlerzustand statt leerer Seite: ehrlich benennen, Erneut laden anbieten. */
  /* Aktiver Filter als Chip mit Zurücksetzen – man sieht, warum die Liste kurz ist. */
  K.filterChip = function (schluessel, beschriftung, standard) {
    var wert = null; try { wert = sessionStorage.getItem(schluessel); } catch (e) { /* privat */ }
    if (!wert || wert === standard) return "";
    return '<p><span class="filter-chip">Filter: ' + h(beschriftung) + '<button type="button" data-filter-reset="' + h(schluessel) + '" data-filter-standard="' + h(standard || "") + '" aria-label="Filter zurücksetzen">× Zurücksetzen</button></span></p>';
  };
  K.fehlerHtml = function (text) { return '<div class="fehler-box" role="alert"><span class="leer-ic" aria-hidden="true">' + svg("post") + '</span><p><b>Das konnte nicht geladen werden.</b> ' + h(text || "") + '</p><button class="btn btn-signal" data-neuladen>Erneut laden</button></div>'; };
  K.status = function (s, liste) { var x = liste[s] || [s, ""]; return '<span class="pill ' + x[1] + '">' + h(x[0]) + "</span>"; };
  K.portalLink = function (art, token) { return location.origin + location.pathname.replace(/[^/]*$/, "") + "portal.html" + (/[?&]testmodus\b/.test(location.search) ? "?testmodus" : "") + "#" + art + "=" + token; };

  /* ---------- Anmeldung ---------- */
  function authSeite(art, meldung) {
    document.body.className = "auth-body";
    var test = DB.modus === "lokal" ? '<p class="hinweis">Testmodus: ohne Server, alle Daten bleiben nur in diesem Browser.</p>' : "";
    var f = {
      anmelden: '<h1>Anmelden</h1>' + U.feld("email", "E-Mail", "", { typ: "email", pflicht: true, attr: ' autocomplete="email"' }) + U.feld("pw", "Passwort", "", { typ: "password", pflicht: true, attr: ' autocomplete="current-password"' }) +
        '<button class="btn btn-signal breit" type="submit">Anmelden</button><p class="auth-links"><a href="#registrieren">Neu hier? Konto anlegen</a><a href="#vergessen">Passwort vergessen?</a></p>' +
        '<p class="hinweis">Noch keine Bestätigungs-Mail bekommen? <a href="#bestaetigen">E-Mail erneut senden</a>. Ohne Server ausprobieren: <a href="?testmodus">Testmodus</a> – dort klappt die Anmeldung sofort, ohne E-Mail.</p>',
      registrieren: '<h1>Konto anlegen</h1>' + U.feld("name", "Ihr Name", "", { pflicht: true, attr: ' autocomplete="name"' }) + U.feld("email", "E-Mail", "", { typ: "email", pflicht: true, attr: ' autocomplete="email"' }) + U.feld("pw", "Passwort (mind. 8 Zeichen)", "", { typ: "password", pflicht: true, attr: ' minlength="8" autocomplete="new-password"' }) +
        U.feld("agb", "Ich akzeptiere die Nutzungsbedingungen und habe die Datenschutzerklärung gelesen.", false, { typ: "checkbox", attr: " required" }) +
        '<button class="btn btn-signal breit" type="submit">Konto anlegen</button><p class="auth-links"><a href="#anmelden">Schon ein Konto? Anmelden</a><a href="../nutzungsbedingungen.html" target="_blank">Nutzungsbedingungen</a><a href="../datenschutz.html" target="_blank">Datenschutz</a></p>',
      vergessen: '<h1>Passwort vergessen</h1><p>Sie bekommen eine E-Mail mit einem Link zum Zurücksetzen.</p>' + U.feld("email", "E-Mail", "", { typ: "email", pflicht: true }) + '<button class="btn btn-signal breit" type="submit">Link senden</button><p class="auth-links"><a href="#anmelden">Zurück zur Anmeldung</a></p>',
      bestaetigen: '<h1>E-Mail bestätigen</h1>' +
        '<p>Wir haben eine E-Mail an <b>' + h(warten || "Ihre Adresse") + '</b> geschickt. Bitte den Link darin antippen – danach klappt die Anmeldung.</p>' +
        U.feld("email", "E-Mail-Adresse des Kontos", warten, { typ: "email", pflicht: true, attr: ' autocomplete="email"' }) +
        '<button class="btn btn-signal breit" type="submit">E-Mail erneut senden</button>' +
        '<p class="hinweis">Kommt keine E-Mail? Bitte prüfen Sie den Spam-Ordner und ob die Adresse oben richtig geschrieben ist. Der Versand kann ein paar Minuten dauern – fordern Sie die E-Mail dann einfach noch einmal an.</p>' +
        '<p class="auth-links"><a href="#anmelden">Zur Anmeldung</a><a href="?testmodus">Ohne E-Mail: Testmodus</a></p>',
      "passwort-neu": '<h1>Neues Passwort</h1>' + U.feld("pw", "Neues Passwort (mind. 8 Zeichen)", "", { typ: "password", pflicht: true, attr: ' minlength="8" autocomplete="new-password"' }) + '<button class="btn btn-signal breit" type="submit">Speichern</button>',
      betrieb: '<h1>Ihr Betrieb</h1><p>Noch ein Schritt: Legen Sie Ihren Betrieb oder Ihre Hausverwaltung an. Wenn Sie zu einem bestehenden Betrieb gehören, nutzen Sie den Einladungslink Ihres Chefs.</p>' +
        U.feld("name", "Name des Betriebs bzw. der Verwaltung", "", { pflicht: true }) + U.feld("gewerk", "Gewerk bzw. Art", "", { optionen: [["", "bitte wählen"], "Maler und Lackierer", "SHK", "Elektro", "Dachdecker", "Fenster- und Türenbau", "Tischler und Schreiner", "Metallbau", "Trockenbau", "Zimmerer", "Maurer und Betonbau", "Fliesenleger", "Bodenleger", "Gerüstbau", "Bauunternehmen", "Garten- und Landschaftsbau", "Gebäudereinigung", "Hausmeisterdienst", "Kälte- und Lüftungstechnik", "Solar und Photovoltaik", "Sonstiges Handwerk", ["Hausverwaltung", "Hausverwaltung (Fristen-Service)"]], pflicht: true }) +
        U.feld("inhaber", "Inhaber", (K.ctx.user && K.ctx.user.user_metadata && K.ctx.user.user_metadata.name) || "", { pflicht: true }) +
        U.feld("partner_code", "Partner-Code (falls Sie einen bekommen haben)", (new URLSearchParams(location.search).get("p") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12), { max: 12 }) +
        '<button class="btn btn-signal breit" type="submit">Betrieb anlegen</button><p class="auth-links"><a href="#" data-abmelden>Abmelden</a></p>'
    }[art];
    $("#app").innerHTML = '<main class="auth"><aside class="auth-seite" aria-hidden="true"><span class="auth-marke"><span class="logo-k">k.</span> Kundario</span><h2>Von der Anfrage bis zur Zahlung.<br>Ohne Zettel, ohne Vergessen.</h2><ul><li><b>Jeden Morgen</b> sehen, was heute Geld bringt</li><li><b>Kein Angebot</b> geht mehr ohne Nachfassen verloren</li><li><b>Aufmaß, Bericht, Unterschrift</b> direkt auf der Baustelle</li></ul><p>Im Browser, am PC und am Handy · ohne App-Store</p></aside><div class="auth-spalte"><button class="theme-knopf" data-theme-knopf aria-label="Hell oder dunkel umschalten" aria-pressed="' + (document.documentElement.getAttribute("data-theme") === "dark") + '">◐</button><a class="auth-logo" href="../index.html"><span class="logo-k">k.</span> Kundario</a><form class="auth-karte" data-auth="' + art + '" novalidate>' + (meldung ? '<p class="meldung" role="alert">' + h(meldung) + "</p>" : "") + f + test + "</form></div></main>";
    if (art === "betrieb" && /[?&]art=hausverwaltung\b/.test(location.search)) { var gw = document.querySelector("select[name=gewerk]"); if (gw) gw.value = "Hausverwaltung"; }
  }
  document.addEventListener("submit", async function (e) {
    var f = e.target.closest("[data-auth]"); if (!f) return; e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    var art = f.getAttribute("data-auth"), v = function (n) { return f.elements[n] ? f.elements[n].value.trim() : ""; }, btn = f.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      if (art === "anmelden") {
        try { await DB.auth.anmelden(v("email"), f.elements.pw.value); location.hash = ""; await start(); }
        catch (x) {
          if (x && (x.code === "email_not_confirmed" || /not confirmed/i.test(x.message || ""))) {
            warten = v("email");
            authSeite("bestaetigen", "Die Adresse ist noch nicht bestätigt. Wir haben gerade eine neue E-Mail angefordert – bitte prüfen Sie auch den Spam-Ordner.");
            await DB.auth.bestaetigungSenden(warten).catch(function () { /* Meldung steht schon oben */ });
            return;
          }
          throw x;
        }
      }
      else if (art === "registrieren") { var r = await DB.auth.registrieren(v("email"), f.elements.pw.value, v("name")); if (r.bestaetigen) { warten = v("email"); authSeite("bestaetigen"); } else await start(); }
      else if (art === "bestaetigen") { warten = v("email") || warten; if (!warten) throw new Error("Bitte die E-Mail-Adresse des Kontos eingeben."); await DB.auth.bestaetigungSenden(warten); authSeite("bestaetigen", "Neue E-Mail angefordert. Bitte auch den Spam-Ordner prüfen."); }
      else if (art === "vergessen") { await DB.auth.passwortVergessen(v("email")); authSeite("anmelden", "Wenn die Adresse bei uns registriert ist, kommt gleich eine E-Mail mit einem Link."); }
      else if (art === "passwort-neu") { await DB.auth.passwortSetzen(f.elements.pw.value); location.hash = ""; U.toast("Passwort gespeichert."); await start(); }
      else if (art === "betrieb") { var neuId = await DB.rpc("betrieb_anlegen", { p_name: v("name"), p_gewerk: v("gewerk"), p_inhaber: v("inhaber") }); if (v("partner_code") && neuId) await DB.rpc("partner_code_setzen", { p_betrieb: neuId, p_code: v("partner_code") }).catch(function () { U.toast("Der Partner-Code konnte nicht übernommen werden – Ihr Betrieb ist trotzdem angelegt. Bitte melden Sie den Code bei Kundario.", "fehler"); }); U.toast("Betrieb angelegt. Willkommen!"); await start(); }
    } catch (x) {
      /* Fehler bleibt sichtbar im Formular stehen (nicht nur als kurze Meldung) */
      var altM = f.querySelector(".meldung"); if (altM) altM.remove();
      f.insertAdjacentHTML("afterbegin", '<p class="meldung" role="alert">' + h((x && x.message) || "Etwas ist schiefgelaufen.") + "</p>");
      U.fehler(x);
    } finally { btn.disabled = false; }
  });
  window.addEventListener("hashchange", function () {
    var hs = location.hash.slice(1);
    if (/^\/(betreiber|partner)/.test(hs) && K.ctx.betrieb) { location.reload(); return; }   // Betreiber-/Partnerbereich hat einen eigenen Rahmen
    if (["anmelden", "registrieren", "vergessen"].indexOf(hs) > -1 && !K.ctx.user) return authSeite(hs);
    if (K.ctx.betrieb) zeigen();
  });
  document.addEventListener("click", async function (e) {
    if (e.target.closest("[data-abmelden]")) { e.preventDefault(); await DB.auth.abmelden(); try { sessionStorage.clear(); } catch (x) { /* Filter des alten Kontos nicht weitergeben */ } K.ctx = { user: null, betrieb: null, ich: null, team: [] }; badgeStand = null; badgeBetrieb = null; authSeite("anmelden", "Sie sind abgemeldet."); return; }
    if (e.target.closest("[data-neuladen]")) { e.preventDefault(); zeigen(); return; }
    if (e.target.closest("[data-theme-knopf]")) { var dunkel = document.documentElement.getAttribute("data-theme") !== "dark"; document.documentElement.setAttribute("data-theme", dunkel ? "dark" : "light"); try { localStorage.setItem("kundario-design", dunkel ? "dunkel" : "hell"); } catch (x) {} document.querySelectorAll("[data-theme-knopf]").forEach(function (b) { b.setAttribute("aria-pressed", String(dunkel)); }); return; }
    if (e.target.closest("[data-zurueck]")) { history.back(); return; }
    if (e.target.closest("[data-plus]")) { plusSchalten(!document.querySelector("[data-plus-blatt].offen")); return; }
    if (e.target.closest("[data-plus-dim],[data-plus-punkt]")) { plusSchalten(false); if (e.target.closest("[data-plus-dim]")) return; }
    var fr = e.target.closest("[data-filter-reset]");
    if (fr) { e.preventDefault(); try { if (fr.dataset.filterStandard) sessionStorage.setItem(fr.dataset.filterReset, fr.dataset.filterStandard); else sessionStorage.removeItem(fr.dataset.filterReset); } catch (x) { /* privat */ } zeigen(); return; }
    if (e.target.closest("[data-menue]")) { var offen = document.body.classList.toggle("menue-offen"); document.querySelectorAll("[data-menue]").forEach(function (b) { b.setAttribute("aria-expanded", String(offen)); }); return; }
    if (document.body.classList.contains("menue-offen") && !e.target.closest(".nav")) { document.body.classList.remove("menue-offen"); }
    if (e.target.closest(".nav a")) document.body.classList.remove("menue-offen");
  });

  /* ---------- Start ---------- */
  async function start() {
    try {
      var u = await DB.auth.nutzer();
      if (location.hash === "#passwort-neu" && u) { K.ctx.user = u; return authSeite("passwort-neu"); }
      if (!u) { var hs = location.hash.slice(1); return authSeite(["registrieren", "vergessen"].indexOf(hs) > -1 ? hs : (new URLSearchParams(location.search).get("einladung") ? "registrieren" : "anmelden"), new URLSearchParams(location.search).get("einladung") ? "Sie wurden eingeladen. Legen Sie ein Konto mit der E-Mail an, an die die Einladung ging – oder melden Sie sich an." : ""); }
      K.ctx.user = u;
      var token = new URLSearchParams(location.search).get("einladung");
      if (token) { try { await DB.rpc("einladung_annehmen", { p_token: token }); U.toast("Einladung angenommen."); } catch (x) { U.fehler(x); } history.replaceState(null, "", location.pathname); }
      if (DB.modus === "lokal" && /[?&]betreiber\b/.test(location.search)) await DB.rpc("testbetreiber_werden").catch(function () {});   // nur Testmodus
      var mg = await DB.liste("mitglieder", { wo: { user_id: u.id, aktiv: true } });
      if (K.sonderStart && (!mg.length || /^#\/(betreiber|partner)/.test(location.hash)) && (await K.sonderStart(!mg.length))) return;
      if (!mg.length) return authSeite("betrieb");
      K.ctx.ich = mg[0];
      K.ctx.betrieb = await DB.eins("betriebe", mg[0].betrieb_id);
      K.ctx.team = await DB.liste("mitglieder", { wo: { betrieb_id: K.ctx.betrieb.id }, sortiere: "name.asc" });
      K.kundenAnredeAktiv = DB.modus === "lokal";
      if (DB.modus !== "lokal") { try { await K.liste("kunden", { select: "id,anrede", limit: 1 }); K.kundenAnredeAktiv = true; } catch (x) { K.kundenAnredeAktiv = false; } }
      await K.ladeFunktionen();
      rahmen(); zeigen();
    } catch (x) {
      if (x && x.code === "abgemeldet") return authSeite("anmelden", x.message);
      $("#app").innerHTML = '<main class="auth"><div class="auth-karte"><h1>Verbindung fehlgeschlagen</h1><p role="alert">' + h(x.message) + '</p><p>Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal. Ihre Daten bleiben gespeichert.</p><p><button class="btn btn-signal" data-neuladen-seite>Erneut versuchen</button></p><p class="auth-links"><a href="?testmodus">Ohne Server: Testmodus öffnen</a></p></div></main>';
      var nb = document.querySelector("[data-neuladen-seite]"); if (nb) nb.addEventListener("click", function () { location.reload(); });
    }
  }

  function rahmen() {
    document.body.className = "app-body";
    var c = K.ctx;
    $("#app").innerHTML =
      '<header class="leiste"><button class="menue-knopf" data-menue aria-label="Menü" aria-expanded="false">☰</button><button class="zurueck-knopf" data-zurueck aria-label="Zurück">‹</button><a class="logo" href="#/uebersicht"><span class="logo-k">k.</span><span><b>Kundario</b><small>' + h(c.betrieb.name) + "</small></span></a>" +
        (DB.modus === "lokal" ? '<span class="testpunkt" role="status" title="Testmodus: Daten nur in diesem Browser" aria-label="Testmodus"></span>' : "") +
        (K.istVerwaltung() ? "" : '<form class="leiste-suche" data-f="sucheKopf" role="search"><input type="search" name="q" placeholder="Suchen …" aria-label="Suchen"></form>') + '<div class="leiste-rechts"><span class="ich">' + h(c.ich.name) + " · " + h(K.rolleName[c.ich.rolle]) + '</span><button class="theme-knopf" data-theme-knopf aria-label="Hell oder dunkel umschalten" aria-pressed="' + (document.documentElement.getAttribute("data-theme") === "dark") + '">◐</button><button class="btn btn-outline klein" data-abmelden>Abmelden</button></div></header>' +
      '<nav class="nav" aria-label="Bereiche">' + (K.istVerwaltung() ? "" : '<div class="nav-modus" role="group" aria-label="Menü"><button type="button" data-navmodus="einfach">Einfach</button><button type="button" data-navmodus="alle">Alle</button></div>') + (K.istVerwaltung() ? NAV_HV : NAV).map(function (g) {
        var items = g[1].filter(function (x) { return K.navDarf ? K.navDarf(x[0]) : K.darf(x[0]); }); if (!items.length) return "";
        var einf = function (v) { return K.istVerwaltung() || NAV_EINFACH.indexOf(v) > -1; }, voll = items.every(function (x) { return !einf(x[0]); });
        return '<div class="nav-gruppe' + (voll ? " nav-voll" : "") + '"><span>' + h(g[0]) + "</span>" + items.map(function (x) { return '<a href="#/' + x[0] + '" data-v="' + x[0] + '"' + (einf(x[0]) ? "" : ' class="nav-voll"') + ">" + h(x[1]) + (x[0] === "uebersicht" ? badgeHtml(x[1]) : "") + "</a>"; }).join("") + "</div>";
      }).join("") + '<p class="nav-fuss"><span id="nav-sonder"></span><a href="#" data-abmelden>Abmelden</a> · <a href="../datenschutz.html" target="_blank">Datenschutz</a> · <a href="../impressum.html" target="_blank">Impressum</a></p></nav>' +
      '<main id="inhalt" class="inhalt" tabindex="-1"></main>' +
      '<nav class="unten" aria-label="Schnellzugriff">' + (K.istVerwaltung() ? [["uebersicht", "Heute", "heute"], ["objekte", "Objekte", "haus"], ["fristen", "Fristen", "kalender"], ["meldungen", "Meldungen", "post"]] : UNTEN[K.ctx.ich.rolle]).map(function (x) { return '<a href="#/' + x[0] + '" data-v="' + x[0] + '">' + svg(x[2]) + "<span>" + h(x[1]) + "</span>" + (x[0] === "uebersicht" ? badgeHtml(x[1]) : "") + "</a>"; }).join("") + '<button type="button" data-menue aria-expanded="false" aria-label="Menü öffnen">' + svg("mehr") + "<span>Mehr</span></button></nav>" + plusHtml();
    if (badgeStand !== null && badgeBetrieb === c.betrieb.id) badgeSetzen(badgeStand, badgeBetrieb);
    badgeTimerStarten(); badgeAktualisieren();
  }

  function plusHtml() {
    var punkte = [["anfragen", "Anfrage", "post", "#/anfragen/neu"], ["kunden", "Kunde", "heute", "#/kunden/neu"], ["kalender", "Termin", "kalender", null], ["angebote", "Angebot", "auftrag", "#/angebote/neu"], ["rechnungen", "Rechnung", "euro", "#/rechnungen/neu"]]
      .filter(function (x) { return K.darf(x[0]); });
    if (!punkte.length) return "";
    return '<div class="plus-dim" data-plus-dim></div><div class="plus-blatt" data-plus-blatt role="menu" aria-label="Neu anlegen">' +
      punkte.map(function (x) { var innen = '<span class="bereich-ic ic-orange" aria-hidden="true">' + svg(x[2]) + "</span>" + x[1];
        return x[3] ? '<a href="' + x[3] + '" data-plus-punkt>' + innen + "</a>" : '<button type="button" data-a="terminNeu" data-plus-punkt>' + innen + "</button>"; }).join("") +
      '</div><button type="button" class="plus-knopf" data-plus aria-label="Neu anlegen" aria-expanded="false">+</button>';
  }
  function plusSchalten(offen) {
    document.querySelectorAll("[data-plus-blatt],[data-plus-dim]").forEach(function (e) { e.classList.toggle("offen", offen); });
    var b = document.querySelector("[data-plus]"); if (b) { b.classList.toggle("offen", offen); b.setAttribute("aria-expanded", String(offen)); }
  }
  var laeuft = 0;
  async function zeigen() {
    navModus();
    if (!K.ctx.betrieb) return;
    var route = location.hash || "#/uebersicht";
    if (K.aktRoute !== route) { if (U.dialogSchliessen) U.dialogSchliessen(); K.aktRoute = route; }
    var teile = (location.hash.replace(/^#\/?/, "") || "uebersicht").split("/"), view = teile[0], id = teile[1], extra = teile[2];
    if (!K.views[view]) { view = "uebersicht"; id = null; history.replaceState(null, "", location.pathname + location.search + "#/uebersicht"); }
    K.aktView = view;
    if (!K.darf(view)) { var eg = K.editionGrund(view); view = "uebersicht"; U.toast(eg ? "Dieser Bereich ist in Ihrer Edition nicht enthalten. Kundario schaltet ihn auf Wunsch frei – Ihre Daten bleiben dabei erhalten." : "Dieser Bereich ist für Ihre Rolle nicht freigegeben."); }
    document.querySelectorAll(".nav a, .unten a").forEach(function (a) { var aktiv = a.getAttribute("data-v") === view; a.classList.toggle("aktiv", aktiv); if (aktiv) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var m = $("#inhalt"), nr = ++laeuft, routenWechsel = K._letzteRoute !== route;
    /* Bei Neuzeichnen derselben Seite (Filter, Suche): Fokus, Cursor und
       Scrollstand erhalten statt an den Anfang zu springen. */
    var akt = document.activeElement, fokusMerker = null, scrollY = window.scrollY;
    if (!routenWechsel && akt && m.contains(akt) && (akt.dataset.suche || akt.name)) fokusMerker = { suche: akt.dataset.suche || "", name: akt.name || "", pos: akt.selectionStart };
    if (routenWechsel) m.innerHTML = '<div class="laden">Wird geladen …</div>';
    try {
      var html = await K.views[view](id, extra);
      if (nr !== laeuft) return;
      if (typeof html === "string") m.innerHTML = html;
      if (K.views[view].danach) await K.views[view].danach(id, extra);
      if (nr !== laeuft) return;
      K.zaehlen(m); K.handyTabellen(m); K.schritte(m); if (K.hilfeKnopf) K.hilfeKnopf(); if (K.offlineBand) K.offlineBand();
      K._letzteRoute = route;
      if (routenWechsel) { m.focus({ preventScroll: true }); window.scrollTo(0, 0); }
      else {
        window.scrollTo(0, scrollY);
        if (fokusMerker) { var n = fokusMerker.suche ? m.querySelector('[data-suche="' + fokusMerker.suche + '"]') : m.querySelector('[name="' + fokusMerker.name + '"]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(fokusMerker.pos, fokusMerker.pos); } catch (e) { /* kein Textfeld */ } } }
      }
    } catch (x) { if (nr === laeuft) m.innerHTML = K.fehlerHtml(x.message || String(x)); U.fehler(x); }
    badgeAktualisieren();   // bei jedem Routenwechsel neu zählen (läuft schon eine Zählung, wird sie geteilt)
  }
  // Zahlen in Kacheln hochzählen lassen (nur wenn Bewegung erwünscht)
  K.zaehlen = function (wurzel) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    wurzel.querySelectorAll("[data-zaehl]").forEach(function (el) {
      var text = el.textContent, euro = /€/.test(text), ziel = U.zahl(text.replace(/[^\d,.-]/g, "")); if (!ziel) return;
      var t0 = performance.now(), dauer = 700;
      function schritt(t) { var p = Math.min(1, (t - t0) / dauer), w = ziel * (1 - Math.pow(1 - p, 3)); el.textContent = euro ? U.eur(w) : String(Math.round(w)); if (p < 1) requestAnimationFrame(schritt); else el.textContent = text; }
      requestAnimationFrame(schritt);
    });
  };
  // Auf dem Handy werden Tabellen zu Karten: jede Zelle bekommt ihre Spaltenüberschrift
  K.handyTabellen = function (wurzel) {
    wurzel.querySelectorAll(".tabelle:not(.plantafel) table:not(.pe):not(.mat):not(.am)").forEach(function (t) {
      var kopf = Array.prototype.map.call(t.querySelectorAll("thead th"), function (th) { return th.textContent.trim(); });
      if (!kopf.length) return; t.classList.add("karten-tabelle");
      t.querySelectorAll("tbody tr").forEach(function (tr) { Array.prototype.forEach.call(tr.children, function (td, i) { if (kopf[i]) td.setAttribute("data-label", kopf[i]); }); });
    });
  };
  /* Eingaben am Handy Schritt für Schritt (eine Gruppe je Bildschirm,
     Zurück + Fortschritt), am PC gruppiert auf einer Seite. */
  K.schritte = function (wurzel) {
    wurzel.querySelectorAll("form[data-schritte]").forEach(function (f) {
      if (f.dataset.schritteFertig) return; f.dataset.schritteFertig = "1";
      var gruppen = Array.prototype.filter.call(f.children, function (e) {
        return e.classList.contains("raster") || e.tagName === "DETAILS" || e.tagName === "FIELDSET"; });
      if (gruppen.length === 1 && gruppen[0].classList.contains("raster") && gruppen[0].children.length > 5) {
        var felder = Array.prototype.slice.call(gruppen[0].children), neu = [];
        for (var c = 0; c < felder.length; c += 4) {
          var g = document.createElement("div"); g.className = "raster";
          felder.slice(c, c + 4).forEach(function (x) { g.appendChild(x); });
          f.insertBefore(g, gruppen[0]); neu.push(g);
        }
        gruppen[0].remove(); gruppen = neu;
      }
      if (gruppen.length < 2) return;
      gruppen.forEach(function (g, i) { g.classList.add("schritt-gruppe"); if (i === 0) g.classList.add("aktiv"); });
      var kopf = document.createElement("div"); kopf.className = "schritt-kopf";
      kopf.innerHTML = '<button type="button" class="schritt-zurueck" data-schritt-zurueck aria-label="Zurück">‹</button>' +
        '<span class="schritt-balken"><b style="width:' + Math.round(100 / gruppen.length) + '%"></b></span>' +
        '<span class="still" data-schritt-stand>1 von ' + gruppen.length + "</span>";
      f.insertBefore(kopf, f.firstChild);
      var fuss = f.querySelector(".knoepfe");
      if (fuss) { fuss.classList.add("schritt-fuss");
        var weiter = document.createElement("button"); weiter.type = "button";
        weiter.className = "btn btn-signal schritt-weiter"; weiter.textContent = "Weiter"; weiter.dataset.schrittWeiter = "1";
        fuss.insertBefore(weiter, fuss.firstChild); }
      var i = 0, balken = kopf.querySelector(".schritt-balken b"), stand = kopf.querySelector("[data-schritt-stand]");
      var zeigenSchritt = function (n) {
        i = Math.max(0, Math.min(gruppen.length - 1, n));
        gruppen.forEach(function (g, j) { g.classList.toggle("aktiv", j === i); });
        balken.style.width = Math.round((i + 1) / gruppen.length * 100) + "%";
        stand.textContent = (i + 1) + " von " + gruppen.length;
        var w = f.querySelector("[data-schritt-weiter]"); if (w) w.style.display = i === gruppen.length - 1 ? "none" : "";
        var submit = f.querySelector('button[type="submit"], .knoepfe .btn-signal:not(.schritt-weiter)');
        if (submit && window.matchMedia("(max-width: 860px)").matches) submit.style.display = i === gruppen.length - 1 ? "" : "none";
        var feld = gruppen[i].querySelector("input,select,textarea"); if (feld && window.matchMedia("(max-width: 860px)").matches) feld.focus({ preventScroll: true });
      };
      kopf.querySelector("[data-schritt-zurueck]").addEventListener("click", function () { if (i === 0) history.back(); else zeigenSchritt(i - 1); });
      var wBtn = f.querySelector("[data-schritt-weiter]");
      if (wBtn) wBtn.addEventListener("click", function () {
        var pflicht = gruppen[i].querySelectorAll("[required]");
        for (var j = 0; j < pflicht.length; j++) if (!pflicht[j].checkValidity()) { pflicht[j].reportValidity(); return; }
        zeigenSchritt(i + 1);
      });
      zeigenSchritt(0);
    });
  };
  K.zeigen = zeigen;
  window.addEventListener("load", start);
})();
