/* Kundario – Offline-Start der App.
   Holt immer zuerst die aktuelle Version aus dem Netz. Nur ohne Netz wird die
   zuletzt gespeicherte App-Hülle verwendet. Kundendaten werden hier nicht gespeichert. */
var CACHE = "kundario-app-20261227-34";
/* Hülle = alles, was app/index.html lädt (Skripte, Styles, Symbole), plus die
   Dateien, die die App erst bei Bedarf nachlädt (Schriften, Barcode, Portal).
   Fehlt hier eine Datei aus index.html, startet die App ohne Netz nicht. */
var HUELLE = [
  "./", "index.html", "manifest.webmanifest",
  "../css/style.css", "app.css", "design.css",
  "../fonts/figtree.woff2", "../fonts/inter-latin.woff2", "../fonts/Figtree-Regular.ttf",
  "../img/favicon.svg", "../img/apple-touch-icon.png",
  "js/config.js", "js/db.js", "js/ui.js",
  "vendor/qrcode-generator-2.0.4.js", "js/epc.js", "js/app.js", "js/kern.js",
  "vendor/pdf-lib-1.17.1.min.js", "vendor/fontkit-1.1.1.umd.min.js", "vendor/sRGB2014.icc",
  "vendor/zxing-browser-0.1.5.min.js",
  "js/geld.js", "js/zugferd.js", "js/mehr.js", "js/hilfe.js", "js/ausbau.js",
  "js/finanzen.js", "js/handwerk.js", "js/belege.js", "js/buero.js", "js/profi.js",
  "js/planung.js", "js/bauteile.js", "js/bauteile_sprache.js", "js/bauteilpreise.js",
  "js/checklisten.js", "js/vorort.js", "js/aufmassdruck.js", "js/heute.js",
  "js/verwaltung.js", "js/verwaltung_import.js", "js/anfragelink.js",
  "../supabase/functions/_shared/uebergabe.js", "js/uebergabe_app.js",
  "js/provision.js", "js/partnerbereich.js", "js/ablauf.js", "js/vorschlag.js",
  "js/startpaket.js", "js/uebernahme.js", "js/ausfuehrung.js", "js/bereiche.js",
  "js/hinweise.js", "js/startassistent.js", "js/aufmass_sprache.js", "js/export.js",
  "js/schnell.js", "js/beleg_lesen.js", "js/rueckruf.js", "js/portal.js"
];

self.addEventListener("install", function (e) {
  /* Einzeln cachen statt alles-oder-nichts: Eine fehlende oder nicht erreichbare Datei
     darf die ganze Hülle nicht verhindern – der Rest startet trotzdem offline. */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(HUELLE.map(function (url) { return c.add(url).catch(function () { /* diese Datei fehlt dann offline, der Rest bleibt */ }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf("kundario-app-") === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;          // Server-Daten nie hier zwischenspeichern
  if (/portal\.html$/.test(u.pathname)) return;                              // Kundenportal immer frisch
  /* Hülle immer frisch prüfen (no-cache) und höchstens 4 Sekunden aufs Netz
     warten – sonst startet die gespeicherte Hülle statt endlos zu laden. */
  var huelle = r.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname) || /\.(html|js|css)$/.test(u.pathname);
  var netz = fetch(r, huelle ? { cache: "no-cache" } : undefined).then(function (antwort) {
    if (antwort.ok) { var kopie = antwort.clone(); caches.open(CACHE).then(function (c) { c.put(r, kopie); }); }
    return antwort;
  });
  var ausCache = function () {
    return caches.match(r, { ignoreSearch: true }).then(function (t) { return t || (r.mode === "navigate" ? caches.match("index.html") : Response.error()); });
  };
  e.respondWith(Promise.race([
    netz.catch(function () { return ausCache(); }),
    new Promise(function (fertig) { setTimeout(function () { ausCache().then(function (t) { if (t && t.type !== "error") fertig(t); }); }, 4000); })
  ]));
});
