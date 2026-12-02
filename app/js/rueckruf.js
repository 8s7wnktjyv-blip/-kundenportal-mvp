/* Kundario – Rückruf-Wunsch in „Heute entscheiden“ (K3).
   Ein Kunde bittet über den Anfrage-Link oder die Website um einen Rückruf mit
   Zeitfenster. Der Wunsch steht ganz oben in „Heute entscheiden“ – ohne
   Telefon-KI und ohne Kosten. */
(function () {
  "use strict";
  var DB = window.KDB, U = window.U, h = U.h;

  // Offene Rückruf-Wünsche: alles lesen und im Browser filtern – so klappt es
  // auch, wenn die Datenbank das Feld (noch) nicht kennt.
  K.rueckrufe = async function () {
    if (!K.darf || !K.darf("anfragen")) return [];
    try {
      var l = await K.liste("anfragen", { sortiere: "created_at.desc", limit: 50 });
      return l.filter(function (a) { return (a.rueckruf === true || String(a.rueckruf) === "true") && ["neu", "in_pruefung"].indexOf(a.status) > -1; });
    } catch (e) { return []; }
  };

  if (K.heutePunkte) {
    var alt = K.heutePunkte;
    K.heutePunkte = async function () {
      var p = await alt();
      try {
        var l = await K.rueckrufe(), km = await K.kundenMap();
        l.forEach(function (a) {
          var k = km[a.kunde_id];
          p.push({ stufe: "kritisch", punkte: 950 + (+a.wert_geschaetzt || 0) / 10000, verb: "Rückruf vereinbaren", was: a.betreff + (k ? " · " + k.name : ""), grund: "Rückruf gewünscht" + (a.rueckruf_zeitfenster ? ": " + a.rueckruf_zeitfenster : ""), betrag: null, knopf: "Öffnen", link: "#/anfragen/" + a.id });
        });
      } catch (e) { /* ohne Rückruf-Feld bleibt es wie bisher */ }
      return p.sort(function (a, b) { return b.punkte - a.punkte; });
    };
  }

  // Zusätzlich als eigener Block in der Karte „Heute entscheiden“ – sichtbar,
  // auch wenn die Punkte-Liste schon voll ist.
  if (K.heuteHtml) {
    var altHtml = K.heuteHtml;
    K.heuteHtml = async function () {
      var html = await altHtml();
      try {
        var l = await K.rueckrufe(), km = await K.kundenMap();
        if (!l.length) return html;
        var liste = '<ul class="liste rueckruf-liste"><li><b>Rückruf gewünscht</b> ' +
          l.slice(0, 5).map(function (a) { var k = km[a.kunde_id]; return '<a class="hz-text" href="#/anfragen/' + a.id + '">' + h(a.betreff) + (k ? " · " + h(k.name) : "") + "<small>" + h(a.rueckruf_zeitfenster ? "Zeitfenster " + a.rueckruf_zeitfenster : "ohne Zeitfenster") + "</small></a>"; }).join(" ") + "</li></ul>";
        var pos = html.lastIndexOf("</section>");
        if (pos > -1) html = html.slice(0, pos) + liste + html.slice(pos);
      } catch (e) { /* ohne Rückruf-Feld bleibt es wie bisher */ }
      return html;
    };
  }

  // Abhaken: Rückruf ist erledigt, sobald die Anfrage beantwortet ist
  K.aktion.rueckrufErledigt = async function (el) {
    await DB.aendern("anfragen", el.dataset.id, { rueckruf: false });
    await K.verlauf("anfrage", el.dataset.id, "Rückruf erledigt");
    U.toast("Rückruf erledigt."); K.neuLaden();
  };
})();
