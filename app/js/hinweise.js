/* Kundario – „So geht's“ nur beim ersten Besuch einer Seite (Ü6).
   Danach bleibt der Knopf ausgeblendet; in Einstellungen → Bereiche ist das abschaltbar.
   Die Hilfe selbst bleibt über das Menü „So geht's“ immer erreichbar. */
(function () {
  "use strict";
  function gelesen() {
    try { var d = JSON.parse(localStorage.getItem("kundario-hinweise-gesehen")); return Array.isArray(d) ? d : []; } catch (e) { return []; }
  }
  function merken(k) {
    var l = gelesen(); if (l.indexOf(k) > -1) return;
    l.push(k);
    try { localStorage.setItem("kundario-hinweise-gesehen", JSON.stringify(l.slice(-300))); } catch (e) { /* privat */ }
  }
  function weg() { Array.prototype.forEach.call(document.querySelectorAll("#inhalt .hilfe-knopf"), function (e) { e.remove(); }); }
  var alt = K.hilfeKnopf;
  K.hilfeKnopf = function () {
    var view = K.aktView || "uebersicht", da = K.hinweiseAn ? K.hinweiseAn() : true;
    var k = (K.bid ? K.bid() : "") + "|" + view;
    if (!da || gelesen().indexOf(k) > -1) { weg(); return; }
    if (alt) alt();
    if (document.querySelector("#inhalt .hilfe-knopf")) merken(k);
  };
})();
