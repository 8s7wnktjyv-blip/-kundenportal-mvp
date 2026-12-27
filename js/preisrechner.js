/* Preisrechner (preise.html): reine Beispielrechnung im Browser, nichts wird gespeichert oder verschickt.
   Modell (docs/ENTSCHEIDUNGEN.md E-086): Start 39 € (1 Büro-Nutzer, 2 Montagekräfte),
   Pro 249 € (3 Büro-Nutzer, 10 Montagekräfte). Weiterer Büro-Nutzer 39 €,
   weitere Montagekraft 12 €, Jahreszahlung zwei Monate gratis, Fristen-Service 5 € je Objekt (ab 10). */
(function () {
  var box = document.getElementById("pr");
  if (!box) return;
  var euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  var PAKET = {
    start: { grundpreis: 39, buero: 1, monteur: 2, alle: false, name: "Start" },
    pro: { grundpreis: 249, buero: 3, monteur: 10, alle: true, name: "Pro" }
  };
  var ZUSATZ = { buero: 39, monteur: 12, fristen: 5 };
  var n = { buero: 1, monteur: 2, fristen: 0 };
  var MAX = { buero: 40, monteur: 100, fristen: 500 }, MIN = { buero: 1, monteur: 0, fristen: 0 };
  function paket() {
    var p = box.querySelector('input[name="pr-paket"]:checked');
    return PAKET[p && p.value === "pro" ? "pro" : "start"];
  }
  function rechne() {
    var pk = paket();
    Object.keys(n).forEach(function (k) { var el = document.getElementById("pr-" + k); if (el) el.textContent = n[k]; });
    var einrichtung = box.querySelector('input[name="pr-einrichtung"]:checked');
    var einmal = einrichtung && einrichtung.value === "partner" ? 750 : 0;
    var zeilen = [["Kundario " + pk.name + ", " + pk.buero + " Büro-Nutzer und " + pk.monteur + " Montagekräfte" + (pk.alle ? ", alle Funktionen" : ""), pk.grundpreis]];
    if (n.buero > pk.buero) zeilen.push([(n.buero - pk.buero) + " × weiterer Büro-Nutzer", (n.buero - pk.buero) * ZUSATZ.buero]);
    if (n.monteur > pk.monteur) zeilen.push([(n.monteur - pk.monteur) + " × weitere Montagekraft", (n.monteur - pk.monteur) * ZUSATZ.monteur]);
    if (n.fristen) zeilen.push([n.fristen + " Objekte × Fristen-Service", Math.max(10, n.fristen) * ZUSATZ.fristen]);
    var summe = zeilen.reduce(function (s, z) { return s + z[1]; }, 0);
    document.getElementById("pr-monat").textContent = euro.format(summe);
    document.getElementById("pr-liste").innerHTML = zeilen.map(function (z) { return "<li><span>" + z[0] + "</span><span>" + euro.format(z[1]) + "</span></li>"; }).join("");
    document.getElementById("pr-einmal").textContent = einmal ? "Einrichtung über Vertriebspartner: " + euro.format(einmal) + " einmalig · Laufzeit und Kündigung stehen im Pilot-Angebot; bei Jahreszahlung zwei Monate gratis" : "Selbsteinrichtung mit Assistent: kostenlos · Laufzeit und Kündigung stehen im Pilot-Angebot; bei Jahreszahlung zwei Monate gratis";
    var fe = document.getElementById("pr-foerder");
    if (fe) { fe.textContent = ""; fe.hidden = true; }
    window.PREIS_AUSWAHL = { paket: pk.name, monat: summe, einmal: einmal, text: zeilen.map(function (z) { return z[0]; }).join(", ") };
    try { document.dispatchEvent(new CustomEvent("preis-geaendert", { detail: window.PREIS_AUSWAHL })); } catch (e) { /* alter Browser */ }
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pr]"); if (!b) return;
    var k = b.getAttribute("data-pr"), d = Number(b.getAttribute("data-d"));
    if (!(k in n)) return;
    if (k === "fristen") n[k] = n[k] === 0 && d > 0 ? 10 : n[k] <= 10 && d < 0 ? 0 : Math.min(MAX[k], Math.max(MIN[k], n[k] + d));
    else n[k] = Math.min(MAX[k], Math.max(MIN[k], n[k] + d));
    rechne();
  });
  box.addEventListener("change", function (e) {
    if (!e.target.closest('[name="pr-paket"]')) { rechne(); return; }
    var pk = paket();   // Paketwechsel: enthaltene Nutzer bleiben, alles darüber zählt als Zusatz
    if (n.buero < pk.buero) n.buero = pk.buero;
    if (n.monteur < pk.monteur) n.monteur = pk.monteur;
    rechne();
  });
  rechne();
})();
