/* Kundario – Aufmaß per Sprache ins Angebot (K1), ohne Server-KI.
   Spracherkennung des Geräts (Web Speech API) oder dasselbe Feld zum Tippen.
   Eigener Parser für Baustellensprache:
     „Wand Küche drei zwanzig mal zwei fünfzig“ → 8,00 m²
     „vier Steckdosen“                          → 4 Stk.
     „zwölf Meter Leitung“                      → 12 m
   Zahlwörter, „komma“, „mal“, m/m²/m³/Stk./h werden erkannt; danach wird der
   Vorschlag aus dem Katalog ergänzt und mit einem Tipp bestätigt. */
(function (g) {
  "use strict";
  var EINER = { null: 0, eins: 1, ein: 1, eine: 1, einen: 1, einem: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9 };
  var ZEHNER = { zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
  var EINHEIT = { meter: "m", metern: "m", m: "m", lfm: "m", laufmeter: "m", quadratmeter: "m²", qm: "m²", m2: "m²", kubikmeter: "m³", m3: "m³", stueck: "Stk.", stk: "Stk.", st: "Stk.", stunden: "h", stunde: "h", std: "h", h: "h" };
  var FUELL = "im in der die das den dem am an auf fuer bitte noch dann etwa ca circa ungefaehr sowie mit ohne und x".split(" ");
  var SUBJEKT = { wand: "Wandfläche", waende: "Wandfläche", decke: "Deckenfläche", decken: "Deckenfläche", boden: "Bodenfläche", boeden: "Bodenfläche", flaeche: "Fläche", raum: "Fläche", raeume: "Fläche" };
  var EINZAHL = { fenster: "Fenster", tueren: "Tür", tuer: "Tür", steckdosen: "Steckdose", dose: "Dose", dosen: "Dose", schalter: "Schalter", heizkoerper: "Heizkörper", leitungen: "Leitung", markisen: "Markise", rolllaeden: "Rollladen", waende: "Wand", kabel: "Kabel", rohre: "Rohr", leisten: "Leiste" };

  function rund(x) { return Math.round((+x || 0) * 100) / 100; }
  function klein(t) {
    return String(t == null ? "" : t).toLowerCase()
      .replace(/²/g, "2").replace(/³/g, "3")
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .replace(/^[^a-z0-9,]+/, "").replace(/[^a-z0-9,]+$/, "").replace(/,$/, "");
  }
  function woerter(text) { return String(text == null ? "" : text).replace(/[.;!?]/g, " ").split(/\s+/).filter(Boolean); }
  function gross(t) { t = String(t || ""); return t ? t.charAt(0).toLocaleUpperCase("de-DE") + t.slice(1) : ""; }

  // Wortzahl: „fünfundzwanzig“ → 25, „einhundertzwanzig“ → 120, „1,23“ → 1.23
  function wortZahl(w) {
    w = klein(w); if (!w) return null;
    if (/^\d+([.,]\d+)?$/.test(w)) return Number(w.replace(",", "."));
    var i = w.indexOf("tausend");
    if (i > -1) { var a = w.slice(0, i), r = w.slice(i + 7); return (a ? wortZahl(a) : 1) * 1000 + (r ? wortZahl(r) || 0 : 0); }
    i = w.indexOf("hundert");
    if (i > -1) { var b = w.slice(0, i), s = w.slice(i + 7); return (b ? wortZahl(b) : 1) * 100 + (s ? wortZahl(s) || 0 : 0); }
    i = w.indexOf("und");
    if (i > 0) { var x = wortZahl(w.slice(0, i)), y = wortZahl(w.slice(i + 3)); if (x != null && y != null) return x + y; }
    if (EINER[w] != null) return EINER[w];
    if (ZEHNER[w] != null) return ZEHNER[w];
    return null;
  }

  // Zahl ab Position i: { wert, bis }. „drei zwanzig“ = 3,20 · „zwei komma fünf“ = 2,5
  // Höchstens zwei Zahlwörter gehören zu einer Zahl – sonst würde die nächste Position mitgelesen.
  function zahlAb(t, i) {
    var j = i, gruppen = [], komma = false;
    while (j < t.length && gruppen.length < 2) {
      var k = klein(t[j]);
      if (k === "komma") { komma = true; j++; continue; }
      var w = wortZahl(k);
      if (w == null) break;
      gruppen.push(w); j++;
    }
    if (!gruppen.length) return null;
    // „drei Meter zwanzig“ = 3,20 m (so spricht man auf der Baustelle)
    if (gruppen.length === 1 && !komma && j + 1 < t.length && /^(meter|m)$/.test(klein(t[j]))) {
      var cm = wortZahl(klein(t[j + 1]));
      if (cm != null && cm >= 1 && cm < 100 && Math.floor(cm) === cm && !EINHEIT[klein(t[j + 2] || "")]) {
        return { wert: rund(gruppen[0] + cm / 100), bis: j + 2, meter: true };
      }
    }
    var wert;
    if (komma && gruppen.length > 1) wert = Number(gruppen[0] + "." + gruppen.slice(1).map(String).join(""));
    else if (gruppen.length === 1) wert = gruppen[0];
    else {
      var d = gruppen.map(String).join("");   // „3“ + „20“ → 320 → 3,20
      wert = d.length >= 3 ? Number(d) / 100 : Number(d) / 10;
    }
    return { wert: rund(wert), bis: j };
  }

  function istZahl(t) { return wortZahl(klein(t)) != null; }
  function istFueg(t) { return FUELL.indexOf(klein(t)) > -1; }
  function istTeiler(t) { return /^(mal|x)$/.test(klein(t)); }

  function singular(w) {
    var k = klein(w);
    if (EINZAHL[k]) return EINZAHL[k];
    var s = String(w).replace(/(en|er|es|e|n|s)$/i, ""); return gross(s || w);
  }
  function themaVor(t, i) {
    for (var k = i - 1; k >= 0; k--) {
      var s = SUBJEKT[klein(t[k])];
      if (s) {
        var raum = "";
        for (var j = k + 1; j < i; j++) {
          if (istZahl(t[j]) || istFueg(t[j]) || EINHEIT[klein(t[j])] || istTeiler(t[j])) continue;
          raum = t[j]; break;
        }
        return { subjekt: s, raum: raum };
      }
    }
    return null;
  }
  function wortNach(t, j) {
    for (var k = j; k < t.length && k < j + 4; k++) {
      if (istZahl(t[k]) || istFueg(t[k]) || istTeiler(t[k]) || EINHEIT[klein(t[k])]) continue;
      return t[k];
    }
    return "";
  }

  function lesen(text) {
    var t = woerter(text), aus = [], i = 0;
    while (i < t.length) {
      var a = zahlAb(t, i);
      if (!a) { i++; continue; }
      var j = a.bis, menge = a.wert, einheit = "";
      var thema = themaVor(t, i);
      if (j < t.length && istTeiler(t[j])) {
        var b = zahlAb(t, j + 1);
        if (b) {
          menge = rund(menge * b.wert); einheit = "m²"; j = b.bis;
          if (j < t.length && istTeiler(t[j])) { var c = zahlAb(t, j + 1); if (c) { menge = rund(menge * c.wert); einheit = "m³"; j = c.bis; } }
        }
      }
      if (!einheit && a.meter) einheit = "m";
      if (!einheit) {
        for (var k = j; k < t.length && k < j + 3; k++) {
          var e = EINHEIT[klein(t[k])];
          if (e) { einheit = e; j = k + 1; break; }
        }
      }
      if (!einheit) {
        var nach = wortNach(t, j);
        if (nach) { einheit = "Stk."; j = j + 1; }
      }
      if (!einheit) einheit = thema ? "m²" : "Stk.";
      var name = "";
      if (einheit === "m²") name = thema ? thema.subjekt + (thema.raum ? " " + gross(thema.raum) : "") : "Fläche";
      else if (einheit === "m³") name = thema ? thema.subjekt + (thema.raum ? " " + gross(thema.raum) : "") : "Volumen";
      else if (einheit === "m") { var n1 = wortNach(t, j - 1); name = n1 && n1 !== t[j - 1] ? gross(n1) : (thema ? thema.subjekt : "Länge"); }
      else if (einheit === "h") { var n2 = wortNach(t, j); name = n2 ? "Arbeitszeit " + gross(n2) : "Arbeitszeit"; }
      else { var n3 = wortNach(t, j - 1); name = n3 ? singular(n3) : "Position"; }
      aus.push({ text: String(name || "Position").trim(), menge: menge, einheit: einheit, quelle: "Sprache" });
      i = j > i ? j : i + 1;
    }
    return aus;
  }

  // Vorschlag aus dem Katalog: passende Artikel mit Preis (nur belegte Wörter)
  function vorschlag(text, artikel) {
    var w = String(text || "").toLowerCase().split(/[^a-zäöüß0-9]+/).filter(function (x) { return x.length >= 4; });
    return (artikel || []).map(function (a) {
      var at = String(a.text || "").toLowerCase(), treffer = w.filter(function (x) { return at.indexOf(x.slice(0, Math.max(4, x.length - 2))) > -1; }).length;
      return { a: a, punkte: treffer };
    }).filter(function (x) { return x.punkte > 0 && x.a.typ !== "text"; })
      .sort(function (x, y) { return y.punkte - x.punkte || String(x.a.text).localeCompare(String(x.a.text)); }).slice(0, 4);
  }

  g.KAufmassSprache = { lesen: lesen, vorschlag: vorschlag, zahl: wortZahl, klein: klein };

  /* ---------- Oberfläche (nur in der App) ---------- */
  if (typeof window === "undefined" || !g.K || !g.U) return;
  var K = g.K, U = g.U, V = K.views, DB = g.KDB, h = U.h;

  K.aktion.diktat = function () {
    var f = document.querySelector("dialog[open] [name=text]"); if (!f) return;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { U.toast("Spracheingabe geht in diesem Browser nicht – bitte tippen (Chrome oder Safari).", "fehler"); return; }
    var e = new SR(); e.lang = "de-DE"; e.interimResults = true;
    U.toast("Sprechen Sie jetzt. Kundario hört zu.");
    e.onresult = function (ev) { var t = ""; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; f.value = t; };
    e.onerror = function () { U.toast("Nichts verstanden – bitte noch einmal oder tippen.", "fehler"); };
    e.start();
  };

  K.aktion.aufmassSprache = async function () {
    if (!K.darf("angebote")) throw new Error("Für Angebote fehlt die Berechtigung.");
    if (!K._angebot || K._angebot.status !== "entwurf") throw new Error("Bitte ein Angebot als Entwurf öffnen.");
    var r = await U.dialog("Aufmaß per Sprache", "<p>Was wurde gemessen? Kundario rechnet die Fläche aus und schlägt passende Positionen aus Ihrem Katalog vor.</p>" +
      '<label class="fld"><span>Messung</span><textarea name="text" rows="4" required placeholder="z. B. Wand Küche drei zwanzig mal zwei fünfzig, vier Steckdosen"></textarea></label>' +
      '<p><button type="button" class="btn btn-outline klein" data-a="diktat">🎤 Sprechen</button></p>' +
      '<p class="still">Ohne Spracherkennung einfach tippen. Beispiele: „Wand Küche drei zwanzig mal zwei fünfzig“, „vier Steckdosen“, „zwölf Meter Leitung“.</p>',
      [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "Rechnen", primaer: true }]);
    if (!r) return;
    var text = String(r.daten.text || "").trim();
    if (!text) throw new Error("Bitte die Messung eintippen oder sprechen.");
    var pos = lesen(text);
    if (!pos.length) throw new Error("Das habe ich nicht verstanden. Beispiel: „Wand Küche drei zwanzig mal zwei fünfzig“.");
    var artikel = await K.liste("artikel", { wo: { aktiv: true } }).catch(function () { return []; });
    var vor = pos.map(function (p) {
      var kat = vorschlag(p.text + " " + text, artikel)[0];
      return { p: p, a: kat ? kat.a : null };
    });
    var liste = '<p class="still">Aus Ihrer Messung – prüfen und mit einem Tippen übernehmen.</p><div class="vs-liste">' + vor.map(function (v, i) {
      return '<label class="vs-zeile"><input type="checkbox" name="v' + i + '" checked><span class="vs-text"><b>' + h(v.p.text) + "</b><small>" + U.zahlText(v.p.menge) + " " + h(v.p.einheit) + " × " + (v.a && +v.a.preis > 0 ? U.eur(v.a.preis) : "Preis fehlt") + "</small></span><span class=\"vs-quelle\">" + h(v.a ? v.a.text : "frei") + "</span></label>";
    }).join("") + "</div>";
    var d = await U.dialog("Vorschlag fürs Angebot", liste, [{ wert: "", text: "Abbrechen" }, { wert: "ok", text: "Ins Angebot", primaer: true }]);
    if (!d || d.wert !== "ok") return;
    var neu = vor.filter(function (v, i) { return d.daten["v" + i]; }).map(function (v) {
      return { id: U.uuid(), typ: "pos", text: v.p.text, langtext: v.a ? v.a.text : "", menge: v.p.menge, einheit: v.p.einheit, preis: +(v.a && v.a.preis) || 0, artikel_id: v.a ? v.a.id : null };
    });
    if (!neu.length) throw new Error("Bitte mindestens eine Position auswählen.");
    var f = document.getElementById("ang-form"), alt = K._angebot.positionen || [];
    var posAlle = (f ? K.posLesen(f, alt) : alt).filter(function (p) { return p.typ !== "pos" || String(p.text).trim(); }).concat(neu);
    var s = U.summen(posAlle, K._angebot.mwst);
    K._angebot = await DB.aendern("angebote", K._angebot.id, { positionen: posAlle, netto: s.netto, brutto: s.brutto });
    await K.verlauf("angebot", K._angebot.id, "Aufmaß per Sprache: " + neu.length + " Positionen");
    U.toast(neu.length + (neu.length === 1 ? " Position" : " Positionen") + " übernommen."); K.neuLaden();
  };

  // Knopf im Angebots-Editor (Entwurf)
  if (V.angebote) {
    var alt = V.angebote.danach;
    V.angebote.danach = async function (id, extra) {
      if (alt) await alt(id, extra);
      if (!id || !K._angebot || K._angebot.status !== "entwurf") return;
      var f = document.getElementById("ang-form"), kn = f && f.querySelector(".knoepfe.links");
      if (!kn || kn.querySelector("[data-a=aufmassSprache]")) return;
      kn.insertAdjacentHTML("beforeend", '<button type="button" class="btn btn-outline klein" data-a="aufmassSprache">🎤 Aufmaß per Sprache</button>');
    };
  }
})(typeof window !== "undefined" ? window : globalThis);
