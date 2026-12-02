/* Kundario – Kernabläufe mit wenig Tipps (Ü4).
   Aus einem angenommenen Angebot in einem Tipp zur Rechnung: Auftrag und
   Rechnungsentwurf entstehen dabei mit – nichts wird doppelt getippt. */
(function () {
  "use strict";
  var V = K.views, h = U.h, DB = window.KDB;

  K.aktion.rechnungAusAngebot = async function (el) {
    var a = await DB.eins("angebote", el.dataset.id); if (!a) return;
    if (!a.kunde_id) throw new Error("Bitte zuerst einen Kunden wählen und speichern.");
    var au = (await K.liste("auftraege", { wo: { angebot_id: a.id } }))[0];
    if (!au) au = await K.neu("auftraege", { nr: await K.nr("AU"), kunde_id: a.kunde_id, angebot_id: a.id, titel: a.titel, wert_netto: a.netto, verantwortlich: K.ctx.user.id, start: U.plusTage(null, 7) });
    var re = (await K.liste("rechnungen", { wo: { auftrag_id: au.id } })).filter(function (x) { return x.status !== "storniert"; })[0];
    if (!re) re = await K.neu("rechnungen", { nr: "ENTWURF-" + U.uuid().slice(0, 10), art: "schluss", kunde_id: a.kunde_id, auftrag_id: au.id, mwst: a.mwst, steuerfall: a.steuerfall || "normal", datum: U.isoTag(), leistungszeitraum: new Date().toLocaleDateString("de-DE", { month: "long", year: "numeric" }), netto: a.netto, brutto: a.brutto, positionen: (a.positionen || []).map(function (p) { return Object.assign({}, p, { id: U.uuid() }); }) });
    await K.verlauf("angebot", a.id, "Auftrag " + au.nr + " und Rechnung angelegt");
    K.go("rechnungen/" + re.id);
  };

  var alt = V.angebote.danach;
  V.angebote.danach = async function (id, extra) {
    if (alt) await alt(id, extra);
    if (!id || !K._angebot || K._angebot.status !== "angenommen" || !K.darf("rechnungen") || K._angebot.rechnung) return;
    var kn = document.querySelector("#inhalt .seite-kopf .kopf-knoepfe");
    if (!kn || kn.querySelector("[data-a=rechnungAusAngebot]")) return;
    kn.insertAdjacentHTML("afterbegin", '<button class="btn btn-signal" data-a="rechnungAusAngebot" data-id="' + h(id) + '">Rechnung stellen</button>');
  };
})();
