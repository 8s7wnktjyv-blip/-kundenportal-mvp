/* Kundario – Rückruf-Wunsch in „Heute entscheiden“ (K3).
   Ein Kunde bittet über den Anfrage-Link oder die Website um einen Rückruf mit
   Zeitfenster. Der Wunsch steht ganz oben in „Heute entscheiden“ – ohne
   Telefon-KI und ohne Kosten. */
(function () {
  "use strict";
  var DB = window.KDB, U = window.U;
  if (!K.heutePunkte) return;
  var alt = K.heutePunkte;
  K.heutePunkte = async function () {
    var p = await alt();
    if (!K.darf("anfragen")) return p;
    try {
      var l = await K.liste("anfragen", { wo: { rueckruf: true }, sortiere: "created_at.desc", limit: 20 });
      var km = await K.kundenMap();
      l.filter(function (a) { return ["neu", "in_pruefung"].indexOf(a.status) > -1; }).forEach(function (a) {
        var k = km[a.kunde_id];
        p.unshift({ stufe: "kritisch", punkte: 950 + (+a.wert_geschaetzt || 0) / 10000, verb: "Rückruf vereinbaren", was: a.betreff + (k ? " · " + k.name : ""), grund: "Rückruf gewünscht" + (a.rueckruf_zeitfenster ? ": " + a.rueckruf_zeitfenster : ""), betrag: null, knopf: "Öffnen", link: "#/anfragen/" + a.id });
      });
    } catch (e) { /* ohne Rückruf-Feld bleibt es wie bisher */ }
    return p.sort(function (a, b) { return b.punkte - a.punkte; });
  };

  // Abhaken: Rückruf ist erledigt, sobald die Anfrage beantwortet ist
  K.aktion.rueckrufErledigt = async function (el) {
    await DB.aendern("anfragen", el.dataset.id, { rueckruf: false });
    await K.verlauf("anfrage", el.dataset.id, "Rückruf erledigt");
    U.toast("Rückruf erledigt."); K.neuLaden();
  };
})();
