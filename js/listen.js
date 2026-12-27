/* =====================================================================
   DIE VIER LISTEN (nur-bei-kundario.html)
   ---------------------------------------------------------------------
   Alle vier Ansichten arbeiten mit EINEM Datenbestand:
   - Rechnungsreife: ein Auftrag ist fertig oder es fehlt etwas
   - Entscheidungsliste: entsteht aus den anderen dreien
   - "Rechnung stellen" legt eine Rechnung an → sie erscheint im
     Geldkalender und verändert die Prognose
   - Verlustgründe: ein fehlender Grund wird zur Entscheidung
   Gespeichert wird nur im Browser (localStorage), nichts auf einem Server.
   ===================================================================== */
(function () {
  "use strict";

  var SPEICHER = "kundario-listen-demo";
  var SCHRITTE = ["Auftrag bestätigt", "Zeiten erfasst", "Material gebucht", "Fotos vorhanden", "Abnahme unterschrieben"];
  var GRUENDE = ["Preis", "Termin", "Kein Bedarf", "Stammkunde beim anderen", "unbekannt"];

  function kopie(x) { return JSON.parse(JSON.stringify(x)); }
  /* Alles aus dem Speicher wird escaped, bevor es als HTML landet. */
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function el(id) { return document.getElementById(id); }
  function euro(n) { return Math.round(n).toLocaleString("de-DE") + " €"; }
  function zwei(n) { return (n < 10 ? "0" : "") + n; }
  function datum(plus) {
    var d = new Date();
    d.setDate(d.getDate() + plus);
    return zwei(d.getDate()) + "." + zwei(d.getMonth() + 1) + ".";
  }

  /* ---------------- Beispieldaten ---------------- */
  var STANDARD = {
    zaehler: 116,
    abschlag: 10,
    erledigt: {},
    auftraege: [
      { id: "a1", name: "Neubau Weber", ort: "Uttenreuth", kunde: "Neubau Weber", betrag: 12300, haken: [1, 1, 1, 1, 1], seither: 0 },
      { id: "a2", name: "Bäckerei Kraus", ort: "Erlangen", kunde: "Bäckerei Kraus", betrag: 2140, haken: [1, 1, 1, 1, 1], seither: 0 },
      { id: "a3", name: "Sanierung Schmidt", ort: "Forchheim", kunde: "Sanierung Schmidt", betrag: 4980, haken: [1, 1, 1, 0, 0], seither: 9 },
      { id: "a4", name: "Praxis Dr. Lang", ort: "Bamberg", kunde: "Praxis Dr. Lang", betrag: 8650, haken: [0, 1, 1, 1, 1], seither: 4 }
    ],
    rechnungen: [
      { id: "r1", nr: "2026-108", kunde: "Bäckerei Kraus", betrag: 6820, tage: 32, median: 21, mahnungen: 0 },
      { id: "r2", nr: "2026-104", kunde: "Familie Reichert", betrag: 12300, tage: 18, median: 26, mahnungen: 0 },
      { id: "r3", nr: "2026-099", kunde: "Hausverwaltung Sommer", betrag: 9450, tage: 41, median: 55, mahnungen: 1 },
      { id: "r4", nr: "2026-112", kunde: "Neubau Weber", betrag: 24900, tage: 9, median: 30, mahnungen: 0 },
      { id: "r5", nr: "2026-115", kunde: "Elektro Häusler", betrag: 3780, tage: 5, median: 14, mahnungen: 0 },
      { id: "r6", nr: "2026-097", kunde: "Praxis Dr. Lang", betrag: 1980, tage: 48, median: 0, mahnungen: 1 }
    ],
    anfragen: [
      { id: "q1", kunde: "Praxis Dr. Lang", text: "Wartet seit zwei Tagen auf einen Terminvorschlag für die Zählermontage.", betrag: 8650, wartet: 2 }
    ],
    verloren: [
      { id: "v1", gruppe: "Fliesenarbeiten", titel: "Bad-Sanierung, 12 m²", unser: 8400, wb: 7300, grund: "Preis", seither: 12 },
      { id: "v2", gruppe: "Fliesenarbeiten", titel: "Gäste-WC", unser: 2100, wb: 2000, grund: "Preis", seither: 26 },
      { id: "v3", gruppe: "Fliesenarbeiten", titel: "Terrasse, 24 m²", unser: 5600, wb: 4900, grund: "Preis", seither: 33 },
      { id: "v4", gruppe: "Trockenbau", titel: "Büroausbau", unser: 14600, wb: 16200, grund: "Preis", seither: 17 },
      { id: "v5", gruppe: "Bad", titel: "Komplettbad", unser: 27900, wb: 22500, grund: "Preis", seither: 21 },
      { id: "v6", gruppe: "Elektro", titel: "Zählerschrank", unser: 3200, wb: null, grund: "unbekannt", seither: 11 },
      { id: "v7", gruppe: "Malerarbeiten", titel: "Fassade", unser: 11500, wb: null, grund: "Termin", seither: 19 },
      { id: "v8", gruppe: "Malerarbeiten", titel: "Treppenhaus", unser: 4300, wb: null, grund: "Kein Bedarf", seither: 28 },
      { id: "v9", gruppe: "Heizung", titel: "Wärmepumpe", unser: 31800, wb: 34500, grund: "Stammkunde beim anderen", seither: 40 }
    ]
  };

  /* ---------------- Speichern (nur in diesem Browser) ---------------- */
  function laden() {
    try {
      var roh = localStorage.getItem(SPEICHER);
      if (!roh) return kopie(STANDARD);
      var d = JSON.parse(roh);
      if (!d || !d.auftraege || !d.rechnungen) return kopie(STANDARD);
      if (!d.anfragen) d.anfragen = kopie(STANDARD.anfragen);
      if (!d.verloren) d.verloren = kopie(STANDARD.verloren);
      if (!d.erledigt) d.erledigt = {};
      if (typeof d.zaehler !== "number") d.zaehler = 116;
      if (typeof d.abschlag !== "number") d.abschlag = 10;
      return d;
    } catch (e) {
      return kopie(STANDARD);
    }
  }
  var S = laden();

  function sichern() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(S)); } catch (e) { /* privater Modus */ }
  }

  var filter = "alle";

  /* ---------------- Rechenwege ---------------- */
  function reif(a) {
    return a.haken.every(function (h) { return !!h; });
  }
  function fehlt(a) {
    var f = [];
    a.haken.forEach(function (h, i) { if (!h) f.push(SCHRITTE[i]); });
    return f;
  }
  function rechnungInfo(r) {
    var tage = (r.median || 30) + 3 * r.mahnungen;
    var rest = tage - r.tage;
    var p = 0.94 - 0.10 * r.mahnungen;
    if (!r.median) p -= 0.15;
    if (rest < -14) p -= 0.10;
    p = Math.max(0.30, Math.min(0.95, p));
    return { r: r, rest: rest, p: p };
  }
  function medianFuer(kunde) {
    var treffer = S.rechnungen.filter(function (r) { return r.kunde === kunde && r.median; });
    return treffer.length ? treffer[0].median : 0;
  }

  /* Die Entscheidungen entstehen aus den anderen drei Ansichten. */
  function entscheidungen() {
    var liste = [];

    S.auftraege.forEach(function (a) {
      if (a.abgerechnet) return;
      if (reif(a)) {
        liste.push({ key: "a:" + a.id + ":rechnung", art: "Rechnung", gruppe: "geld", kunde: a.kunde,
          text: "Alle Nachweise sind da – die Rechnung kann heute raus.", betrag: a.betrag, wartet: 0,
          aktion: "stellen", auftrag: a.id });
      } else {
        liste.push({ key: "a:" + a.id + ":fehlt", art: "Unterlagen", gruppe: "baustelle", kunde: a.kunde,
          text: "Es fehlt: " + fehlt(a).join(", ") + ".", betrag: a.betrag, wartet: a.seither || 3,
          aktion: "reife", auftrag: a.id });
      }
    });

    S.rechnungen.forEach(function (r) {
      var i = rechnungInfo(r);
      if (i.rest < -7) {
        liste.push({ key: "r:" + r.id, art: "Zahlung", gruppe: "geld", kunde: r.kunde,
          text: "Rechnung " + r.nr + " ist " + (-i.rest) + " Tage überfällig, erwartet war sie am " + datum(i.rest) + ".",
          betrag: r.betrag, wartet: -i.rest, aktion: "geld" });
      }
    });

    S.anfragen.forEach(function (q) {
      liste.push({ key: "q:" + q.id, art: "Termin", gruppe: "kunde", kunde: q.kunde,
        text: q.text, betrag: q.betrag, wartet: q.wartet, aktion: "kunde" });
    });

    S.verloren.forEach(function (v) {
      if (v.grund !== "unbekannt") return;
      liste.push({ key: "v:" + v.id, art: "Angebot", gruppe: "geld", kunde: v.titel,
        text: "Verloren, ohne den Grund zu kennen – ein Anruf beim Kunden klärt es.", betrag: v.unser,
        wartet: v.seither || 8, aktion: "verlust" });
    });

    return liste;
  }

  function punkte(x) {
    return x.betrag / 1000 + x.wartet * 2 + (x.gruppe === "kunde" ? 8 : 0);
  }

  var namen = { geld: "Geld", kunde: "Kunde wartet", baustelle: "Baustelle" };

  /* ---------------- Kleine Helfer ---------------- */
  function meldung(text) {
    var t = el("nk-toast");
    if (!t) return;
    t.textContent = text;
    t.classList.add("ist-da");
    clearTimeout(meldung.timer);
    meldung.timer = setTimeout(function () { t.classList.remove("ist-da"); }, 4600);
  }

  function springe(zielId, markiereId) {
    var ziel = el(zielId);
    if (!ziel) return;
    var sanft = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    ziel.scrollIntoView({ behavior: sanft ? "smooth" : "auto", block: "start" });
    if (!markiereId) return;
    var m = el(markiereId);
    if (!m) return;
    m.classList.add("nk-hervor");
    setTimeout(function () { m.classList.remove("nk-hervor"); }, 2600);
  }

  /* ---------------- Prototyp 1: Entscheidungsliste ---------------- */
  function zeichneEntscheidungen() {
    var box = el("nk-entscheidungen");
    if (!box) return;

    var offen = entscheidungen().filter(function (d) { return !S.erledigt[d.key]; });
    var erledigtAnzahl = Object.keys(S.erledigt).length;

    var summe = 0, alt = 0;
    offen.forEach(function (x) { summe += x.betrag; if (x.wartet > alt) alt = x.wartet; });

    el("nk-e-offen").textContent = String(offen.length);
    el("nk-e-geld").textContent = euro(summe);
    el("nk-e-alt").textContent = alt + (alt === 1 ? " Tag" : " Tage");

    var gesamt = offen.length + erledigtAnzahl;
    var anteil = gesamt ? Math.round(erledigtAnzahl / gesamt * 100) : 0;
    var text = el("nk-e-fortschritt");
    if (text) text.textContent = erledigtAnzahl + " erledigt · " + offen.length + " offen";
    var balken = el("nk-e-balken");
    if (balken) balken.style.width = anteil + "%";

    var sichtbar = offen.filter(function (x) { return filter === "alle" || x.gruppe === filter; })
      .sort(function (a, b) { return punkte(b) - punkte(a); });

    if (!sichtbar.length) {
      box.innerHTML = '<li class="nk-row"><div class="nk-row-main"><b>Hier ist nichts offen.</b>' +
        "<small>Wählen Sie „Alles“ oder setzen Sie das Beispiel zurück.</small></div></li>";
      return;
    }

    box.innerHTML = sichtbar.map(function (x) {
      var knoepfe = "";
      if (x.aktion === "stellen") {
        knoepfe += '<button class="nk-knopf ist-stark" type="button" data-stellen="' + x.auftrag + '">Rechnung stellen</button>';
      }
      if (x.aktion === "reife") {
        knoepfe += '<button class="nk-knopf ist-stark" type="button" data-zu="nk-r-liste" data-marke="nk-r-karte-' + x.auftrag + '">Ansehen, was fehlt</button>';
      }
      if (x.aktion === "geld") {
        knoepfe += '<button class="nk-knopf ist-stark" type="button" data-zu="nk-g-liste" data-marke="nk-g-zeile-' + x.key.replace("r:", "") + '">Im Geldkalender</button>';
      }
      if (x.aktion === "verlust") {
        knoepfe += '<button class="nk-knopf ist-stark" type="button" data-zu="nk-v-liste" data-marke="nk-v-zeile-' + x.key.replace("v:", "") + '">Grund eintragen</button>';
      }
      knoepfe += '<button class="nk-knopf" type="button" data-fertig="' + x.key + '">Erledigt</button>';

      return '<li class="nk-row">' +
        '<div class="nk-row-main">' +
          '<span class="nk-badge ist-' + x.gruppe + '">' + x.art + " · " + namen[x.gruppe] + "</span>" +
          "<b>" + esc(x.kunde) + "</b>" +
          "<small>" + esc(x.text) + "</small>" +
        "</div>" +
        '<div class="nk-row-wert"><b>' + euro(x.betrag) + "</b><small>" +
          (x.wartet ? "wartet seit " + x.wartet + " Tagen" : "kann heute raus") + "</small></div>" +
        '<div class="nk-btns">' + knoepfe + "</div>" +
        "</li>";
    }).join("");
  }

  /* ---------------- Prototyp 2: Geldkalender ---------------- */
  function zeichneGeld() {
    var box = el("nk-g-liste");
    if (!box) return;

    var regler = el("nk-abschlag");
    if (regler) regler.value = String(S.abschlag);
    var aus = el("nk-abschlag-aus");
    if (aus) aus.textContent = S.abschlag + " %";

    var infos = S.rechnungen.map(rechnungInfo).sort(function (a, b) { return a.rest - b.rest; });

    var offen = 0, erwartet = 0, sicher = 0;
    infos.forEach(function (i) {
      offen += i.r.betrag;
      erwartet += i.r.betrag * i.p;
      sicher += i.r.betrag * i.p * (1 - S.abschlag / 100);
    });
    el("nk-g-offen").textContent = euro(offen);
    el("nk-g-erwartet").textContent = euro(erwartet);
    el("nk-g-sicher").textContent = euro(sicher);

    var max = 1;
    infos.forEach(function (i) { if (i.r.betrag > max) max = i.r.betrag; });

    var gruppen = [
      { titel: "Überfällig – erwartet, aber nicht da", teste: function (i) { return i.rest < 0; } },
      { titel: "Diese Woche", teste: function (i) { return i.rest >= 0 && i.rest <= 7; } },
      { titel: "Diesen Monat", teste: function (i) { return i.rest > 7 && i.rest <= 30; } },
      { titel: "Später", teste: function (i) { return i.rest > 30; } }
    ];

    var html = "";
    gruppen.forEach(function (g) {
      var teil = infos.filter(g.teste);
      if (!teil.length) return;
      html += '<p class="nk-gruppe">' + g.titel + "</p>";
      html += teil.map(function (i) {
        var wann = i.rest < 0
          ? "erwartet seit " + (-i.rest) + " Tagen"
          : "erwartet am " + datum(i.rest);
        var hinweis = i.r.median ? "" : " · neuer Kunde, keine Historie";
        return '<div class="nk-zeile" id="nk-g-zeile-' + i.r.id + '">' +
          '<div class="nk-zeile-kopf"><span>' + esc(i.r.kunde) + " · Rechnung " + esc(i.r.nr) +
            (i.r.neu ? ' <span class="nk-neu">neu</span>' : "") + "</span>" +
            "<b>" + euro(i.r.betrag) + "</b></div>" +
          '<div class="nk-balken"><i style="width:' + Math.round(i.r.betrag / max * 100) + '%"></i></div>' +
          "<small>" + wann + " · Wahrscheinlichkeit " + Math.round(i.p * 100) + " %" + hinweis + "</small>" +
          "</div>";
      }).join("");
    });

    box.innerHTML = html;
  }

  /* ---------------- Prototyp 3: Rechnungsreife ---------------- */
  function rechnenReife() {
    var reifSumme = 0, blockSumme = 0, anzahl = 0, offene = 0;

    S.auftraege.forEach(function (a) {
      if (a.abgerechnet) return;
      offene += 1;
      var marke = el("nk-r-status-" + a.id);
      if (reif(a)) {
        reifSumme += a.betrag;
        anzahl += 1;
        if (marke) { marke.className = "nk-badge ist-ok"; marke.textContent = "rechnungsreif"; }
      } else {
        blockSumme += a.betrag;
        if (marke) { marke.className = "nk-badge"; marke.textContent = "es fehlt: " + fehlt(a).join(", "); }
      }
    });

    el("nk-r-reif").textContent = euro(reifSumme);
    el("nk-r-block").textContent = euro(blockSumme);
    el("nk-r-anzahl").textContent = anzahl + " von " + offene;
  }

  function zeichneRechnungsreife() {
    var box = el("nk-r-liste");
    if (!box) return;

    var sichtbar = S.auftraege.filter(function (a) { return !a.abgerechnet; });

    if (!sichtbar.length) {
      box.innerHTML = '<p class="nk-klein">Alle Aufträge sind abgerechnet. Die Rechnungen stehen im Geldkalender – setzen Sie das Beispiel zurück, um neu zu beginnen.</p>';
      rechnenReife();
      return;
    }

    box.innerHTML = sichtbar.map(function (a) {
      var knoepfe = "";
      if (reif(a)) {
        knoepfe = '<div class="nk-btns" style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="nk-knopf ist-stark" type="button" data-stellen="' + a.id + '">Rechnung stellen</button></div>';
      }
      return '<div class="nk-auftrag" id="nk-r-karte-' + a.id + '">' +
        '<div class="nk-auftrag-kopf"><b>' + a.name + " · " + a.ort + "</b><span>" + euro(a.betrag) + "</span></div>" +
        '<span class="nk-badge" id="nk-r-status-' + a.id + '"></span>' +
        '<div class="nk-schritte">' + a.haken.map(function (h, s) {
          return '<label><input type="checkbox" data-a="' + a.id + '" data-s="' + s + '"' + (h ? " checked" : "") + "> " + SCHRITTE[s] + "</label>";
        }).join("") + "</div>" + knoepfe + "</div>";
    }).join("");

    rechnenReife();
  }

  /* ---------------- Prototyp 4: Verlustgründe ---------------- */
  function zeichneVerloren() {
    var koerper = el("nk-v-liste");
    if (!koerper) return;

    koerper.innerHTML = S.verloren.map(function (x) {
      return '<tr id="nk-v-zeile-' + x.id + '">' +
        "<td><b>" + x.gruppe + "</b><br><small>" + x.titel + "</small></td>" +
        '<td class="zahl">' + euro(x.unser) + "</td>" +
        '<td class="zahl">' + (x.wb ? euro(x.wb) : "<small>nicht genannt</small>") + "</td>" +
        "<td><select data-grund=\"" + x.id + "\" aria-label=\"Grund für " + x.titel + "\">" +
          GRUENDE.map(function (g) {
            return '<option value="' + g + '"' + (g === x.grund ? " selected" : "") + ">" + g + "</option>";
          }).join("") +
        "</select></td></tr>";
    }).join("");
  }

  function auswertenVerloren() {
    var preis = S.verloren.filter(function (x) { return x.grund === "Preis"; });
    var mitZahl = preis.filter(function (x) { return x.wb; });
    var guenstiger = mitZahl.filter(function (x) { return x.wb < x.unser; });
    var teurer = mitZahl.filter(function (x) { return x.wb > x.unser; });

    var summe = 0;
    guenstiger.forEach(function (x) { summe += (x.unser - x.wb) / x.unser; });
    var schnitt = guenstiger.length ? Math.round(summe / guenstiger.length * 100) : 0;

    var text = "<b>Der Preis ist bei " + preis.length + " von " + S.verloren.length +
      " verlorenen Angeboten der genannte Grund.</b>";

    if (guenstiger.length) {
      text += "<p>In " + guenstiger.length + " von " + mitZahl.length +
        " Fällen mit genannter Zahl war der Wettbewerber wirklich günstiger – im Schnitt lag unser Preis " +
        schnitt + " % darüber.</p>";
    } else {
      text += "<p>Tragen Sie bei einem verlorenen Angebot den Grund „Preis“ ein und, wenn der Kunde ihn genannt hat, den Preis des Wettbewerbers.</p>";
    }
    if (teurer.length) {
      text += "<p>Bei " + teurer.length + " Angebot" + (teurer.length === 1 ? "" : "en") +
        " war der Wettbewerber <b>teurer</b>. Der Preis war dort also nicht der echte Grund – einmal nachfragen, was wirklich gefehlt hat, lohnt sich hier mehr als eine Preissenkung.</p>";
    }
    if (S.verloren.some(function (x) { return x.grund === "unbekannt"; })) {
      text += "<p>Angebote ohne Grund stehen deshalb in der <a href=\"#p1\">Entscheidungsliste</a>: Ein Anruf klärt mehr als eine Vermutung.</p>";
    }
    el("nk-v-fazit").innerHTML = text;

    var gruppen = {};
    S.verloren.forEach(function (x) {
      if (!gruppen[x.gruppe]) gruppen[x.gruppe] = { verloren: 0, preis: 0, summe: 0, mitZahl: 0 };
      gruppen[x.gruppe].verloren += 1;
      if (x.grund === "Preis") {
        gruppen[x.gruppe].preis += 1;
        if (x.wb) {
          gruppen[x.gruppe].mitZahl += 1;
          gruppen[x.gruppe].summe += (x.unser - x.wb) / x.unser;
        }
      }
    });

    el("nk-v-gruppen").innerHTML = Object.keys(gruppen).map(function (name) {
      var g = gruppen[name];
      var abstand, klasse;
      if (!g.mitZahl) {
        abstand = "<small>keine Zahl</small>";
        klasse = "";
      } else {
        var a = Math.round(g.summe / g.mitZahl * 100);
        abstand = (a > 0 ? "+" : "") + a + " %";
        klasse = a > 0 ? "minus" : "plus";
      }
      return "<tr><td>" + name + "</td>" +
        '<td class="zahl">' + g.verloren + "</td>" +
        '<td class="zahl">' + g.preis + "</td>" +
        '<td class="zahl ' + klasse + '">' + abstand + "</td></tr>";
    }).join("");
  }

  /* ---------------- Eine Ansicht in die andere ---------------- */
  function rechnungStellen(auftragId) {
    var a = null;
    S.auftraege.forEach(function (x) { if (x.id === auftragId) a = x; });
    if (!a || a.abgerechnet) return;

    S.zaehler += 1;
    var nr = "2026-" + S.zaehler;
    S.rechnungen.push({
      id: "r" + S.zaehler, nr: nr, kunde: a.kunde, betrag: a.betrag, tage: 0,
      median: medianFuer(a.kunde), mahnungen: 0, neu: true
    });
    a.abgerechnet = true;
    S.erledigt["a:" + a.id + ":rechnung"] = true;
    sichern();

    zeichneEntscheidungen();
    zeichneGeld();
    zeichneRechnungsreife();
    meldung("Rechnung " + nr + " über " + euro(a.betrag) + " steht im Geldkalender – erwartet " +
      datum((medianFuer(a.kunde) || 30)) + ".");
  }

  function allesZeichnen() {
    zeichneEntscheidungen();
    zeichneGeld();
    zeichneRechnungsreife();
    zeichneVerloren();
    auswertenVerloren();
  }

  /* ---------------- Klicks ---------------- */
  var listeEntscheidungen = el("nk-entscheidungen");
  if (listeEntscheidungen) {
    listeEntscheidungen.addEventListener("click", function (e) {
      var fertig = e.target.closest("[data-fertig]");
      var stellen = e.target.closest("[data-stellen]");
      var zu = e.target.closest("[data-zu]");

      if (fertig) {
        S.erledigt[fertig.getAttribute("data-fertig")] = true;
        sichern();
        zeichneEntscheidungen();
        return;
      }
      if (stellen) {
        rechnungStellen(stellen.getAttribute("data-stellen"));
        return;
      }
      if (zu) {
        springe(zu.getAttribute("data-zu"), zu.getAttribute("data-marke"));
      }
    });
  }

  var filterBox = el("nk-e-filter");
  if (filterBox) {
    filterBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-filter]");
      if (!b) return;
      filter = b.getAttribute("data-filter");
      filterBox.querySelectorAll("[data-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      zeichneEntscheidungen();
    });
  }

  var regler = el("nk-abschlag");
  if (regler) {
    regler.addEventListener("input", function () {
      S.abschlag = Number(regler.value);
      sichern();
      zeichneGeld();
    });
  }

  var listeReife = el("nk-r-liste");
  if (listeReife) {
    listeReife.addEventListener("change", function (e) {
      var id = e.target.getAttribute("data-a");
      var s = e.target.getAttribute("data-s");
      if (id === null || s === null) return;
      S.auftraege.forEach(function (a) {
        if (a.id !== id) return;
        a.haken[Number(s)] = e.target.checked ? 1 : 0;
        if (s === "4" && e.target.checked && !a.seither) a.seither = 0;
      });
      sichern();
      rechnenReife();
      zeichneEntscheidungen();
    });
    listeReife.addEventListener("click", function (e) {
      var stellen = e.target.closest("[data-stellen]");
      if (stellen) rechnungStellen(stellen.getAttribute("data-stellen"));
    });
  }

  var listeVerloren = el("nk-v-liste");
  if (listeVerloren) {
    listeVerloren.addEventListener("change", function (e) {
      var id = e.target.getAttribute("data-grund");
      if (!id) return;
      S.verloren.forEach(function (x) { if (x.id === id) x.grund = e.target.value; });
      sichern();
      auswertenVerloren();
      zeichneEntscheidungen();
    });
  }

  function zuruecksetzen() {
    S = kopie(STANDARD);
    filter = "alle";
    sichern();
    if (filterBox) {
      filterBox.querySelectorAll("[data-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed", x.getAttribute("data-filter") === "alle" ? "true" : "false");
      });
    }
    allesZeichnen();
    meldung("Beispiel zurückgesetzt – alle Beispieldaten wie am Anfang.");
  }

  ["nk-e-reset", "nk-r-reset", "nk-g-reset"].forEach(function (id) {
    var b = el(id);
    if (b) b.addEventListener("click", zuruecksetzen);
  });

  /* ---------------- Start ---------------- */
  allesZeichnen();
})();
