/* Kundario – ruhige Bewegung für Website und Demo-Startseite.
   Eigenes CSS/JS, keine Fremdbibliothek. Vorbild: CUNUMA motion.js
   (nur sichtbar = läuft, Licht wandert, ohne JS bleibt alles stehen).
   Grenzen: Scrollen wird nie festgehalten, kein Abschnitt bleibt
   stehen, Wischen wird nicht blockiert (kein preventDefault,
   keine touch-action-Einschränkung). „Bewegung reduzieren“ oder
   fehlendes IntersectionObserver: alles sofort vollständig sichtbar. */
(function () {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("motion");

  /* Karten/Bilder weich einblenden, leicht versetzt */
  var ziele = document.querySelectorAll(
    ".sc-karte,.sc-pl > div,.sc-vgl-karte,.auftrag-schritt,.geraete,.start-card," +
    ".sc-bild,.panel,.kpi,.mg-karte,.preis-karte,.f-karte,figure.einblenden");
  var io = new IntersectionObserver(function (eintraege) {
    eintraege.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("sichtbar"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  ziele.forEach(function (el) { el.classList.add("einblenden"); io.observe(el); });

  /* Zahlen nur echt hochzählen: Start 0, Endwert steht fest im HTML */
  var zahlen = document.querySelectorAll("[data-zahl]");
  var zio = new IntersectionObserver(function (eintraege) {
    eintraege.forEach(function (e) {
      if (!e.isIntersecting) return;
      zio.unobserve(e.target);
      var el = e.target, ziel = parseFloat(el.getAttribute("data-zahl")), suffix = el.getAttribute("data-zahl-suffix") || "";
      if (!isFinite(ziel)) return;
      var t0 = performance.now(), dauer = 900;
      var schritt = function (t) {
        var p = Math.min(1, (t - t0) / dauer), wert = Math.round(ziel * (1 - Math.pow(1 - p, 3)));
        el.textContent = wert.toLocaleString("de-DE") + suffix;
        if (p < 1) requestAnimationFrame(schritt);
      };
      requestAnimationFrame(schritt);
    });
  }, { threshold: 0.4 });
  zahlen.forEach(function (el) { zio.observe(el); });

  /* Geräte-Bühne: leicht räumlich beim Scrollen + Lichtschimmer.
     Nur transform/opacity-Variablen, passive Listener, kein Eingriff
     ins Scrollen. Läuft nur, solange die Bühne sichtbar ist. */
  document.querySelectorAll(".geraete").forEach(function (buehne) {
    var sichtbar = false, raf = 0;
    var malen = function () {
      raf = 0;
      var r = buehne.getBoundingClientRect();
      var q = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      buehne.style.setProperty("--scroll", (q - 0.5).toFixed(3));
      buehne.style.setProperty("--lx", (12 + q * 72).toFixed(1) + "%");
      buehne.style.setProperty("--ly", (22 + q * 40).toFixed(1) + "%");
    };
    var anstossen = function () { if (sichtbar && !raf) raf = requestAnimationFrame(malen); };
    new IntersectionObserver(function (e) {
      sichtbar = e[e.length - 1].isIntersecting;
      if (sichtbar) anstossen();
    }, { rootMargin: "120px" }).observe(buehne);
    addEventListener("scroll", anstossen, { passive: true });
    addEventListener("resize", anstossen, { passive: true });
  });
})();
