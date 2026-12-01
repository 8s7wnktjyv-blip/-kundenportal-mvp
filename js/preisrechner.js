/* Preisrechner (preise.html): reine Beispielrechnung im Browser, nichts wird gespeichert oder verschickt. */
(function () {
  var box = document.getElementById("pr");
  if (!box) return;
  var euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  var n = { buero: 2, aussen: 0, monteur: 2, fristen: 0 };
  var MAX = { buero: 10, aussen: 20, monteur: 60, fristen: 500 }, MIN = { buero: 1, aussen: 0, monteur: 0, fristen: 0 };
  function rechne() {
    Object.keys(n).forEach(function (k) { document.getElementById("pr-" + k).textContent = n[k]; });
    var einrichtung = box.querySelector('input[name="pr-einrichtung"]:checked');
    var einmal = einrichtung && einrichtung.value === "partner" ? 750 : 0;
    var zeilen = [["Grundpreis, alle Funktionen, bis zu 2 Büro-Nutzer", 249]];
    if (n.buero > 2) zeilen.push([(n.buero - 2) + " × weiterer Büro-Nutzer", (n.buero - 2) * 49]);
    if (n.aussen) zeilen.push([n.aussen + " × Außendienst", n.aussen * 59]);
    var bezahlt = Math.max(0, n.monteur - 2);
    if (n.monteur) zeilen.push([n.monteur + " × Montagekraft" + (n.monteur <= 2 ? " (kostenlos)" : " (2 kostenlos)"), bezahlt * 19]);
    if (n.fristen) zeilen.push([n.fristen + " Objekte × Fristen-Service", Math.max(10, n.fristen) * 5]);
    var summe = zeilen.reduce(function (s, z) { return s + z[1]; }, 0);
    document.getElementById("pr-monat").textContent = euro.format(summe);
    document.getElementById("pr-liste").innerHTML = zeilen.map(function (z) { return "<li><span>" + z[0] + "</span><span>" + euro.format(z[1]) + "</span></li>"; }).join("");
    document.getElementById("pr-einmal").textContent = einmal ? "Einrichtung über Vertriebspartner: " + euro.format(einmal) + " einmalig · 12 Monate Laufzeit" : "Selbsteinrichtung mit Assistent: kostenlos · 12 Monate Laufzeit";
    var fe = document.getElementById("pr-foerder");
    if (fe) { fe.textContent = ""; fe.hidden = true; }
    window.PREIS_AUSWAHL = { monat: summe, einmal: einmal, text: zeilen.map(function (z) { return z[0]; }).join(", ") };
    try { document.dispatchEvent(new CustomEvent("preis-geaendert", { detail: window.PREIS_AUSWAHL })); } catch (e) { /* alter Browser */ }
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pr]"); if (!b) return;
    var k = b.getAttribute("data-pr"), d = Number(b.getAttribute("data-d"));
    if (k === "fristen") n[k] = n[k] === 0 && d > 0 ? 10 : n[k] <= 10 && d < 0 ? 0 : Math.min(MAX[k], Math.max(MIN[k], n[k] + d));
    else n[k] = Math.min(MAX[k], Math.max(MIN[k], n[k] + d));
    rechne();
  });
  box.addEventListener("change", rechne);
  rechne();
})();
