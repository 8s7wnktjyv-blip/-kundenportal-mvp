/* Kundario – Bautagesberichte, Mängel und Kolonnen */
(function () {
  "use strict";
  var K = window.K, U = window.U, DB = window.KDB, V = K.views, h = U.h;
  var updateHinweis = function () { return K.kopf("Erweiterung nötig") + K.leer("Diese Funktion wird nach dem Supabase-Update 020 freigeschaltet.", '<a class="btn btn-outline" href="../supabase/EINRICHTEN.md" target="_blank" rel="noopener">Einrichtung ansehen</a>'); };
  async function mitUpdate(fn) {
    try { return await fn(); }
    catch (e) { if (/schema cache|does not exist|not found|42703|42P01/i.test(String(e.message || e))) return updateHinweis(); throw e; }
  }
  var optionen = function (l, leer) { return [["", leer || "– auswählen –"]].concat(l.map(function (x) { return [x.id, x.nr + " · " + x.titel]; })); };
  var statusText = { offen: ["Offen", "warn"], in_arbeit: ["In Arbeit", "info"], behoben: ["Behoben", "ok"] };

  /* ---------- Bautagesbericht ---------- */
  V.bautagebuch = async function (id) {
    return mitUpdate(async function () {
      await K.liste("berichte", { select: "id", wo: { art: "bautag" }, limit: 1 });
      if (id === "neu") {
        var au = await K.liste("auftraege", { wo: { status: ["geplant", "in_arbeit", "pausiert", "abgeschlossen"] }, sortiere: "nr.desc" });
        return K.kopf("Neuer Bautagesbericht", "Tagesstand, Team, Wetter, Behinderungen und Lieferungen festhalten.") +
          '<form class="karte formular" data-f="bautag"><div class="raster">' +
          U.feld("datum", "Datum", U.isoTag(), { typ: "date", pflicht: true }) +
          U.feld("auftrag_id", "Auftrag", "", { optionen: optionen(au, "– ohne Auftrag –") }) +
          U.feld("wetter", "Wetter", "trocken", { optionen: [["trocken", "Trocken"], ["regen", "Regen"], ["frost", "Frost"], ["sturm", "Sturm"], ["wechselhaft", "Wechselhaft"]] }) +
          U.feld("temperatur", "Temperatur (°C)", "", { typ: "number", hilfe: "Optional" }) +
          U.feld("arbeitsstunden", "Arbeitsstunden gesamt", "0", { typ: "number", pflicht: true }) +
          U.feld("arbeit", "Ausgeführte Arbeiten", "", { typ: "textarea", breit: true, pflicht: true }) +
          U.feld("behinderungen", "Behinderungen / Wartezeiten", "", { typ: "textarea", breit: true }) +
          U.feld("lieferungen", "Lieferungen", "", { typ: "textarea", breit: true }) +
          '</div><fieldset class="mitarbeiter"><legend>Anwesendes Team</legend>' + K.ctx.team.filter(function (m) { return m.aktiv; }).map(function (m) { return '<label class="chk"><input type="checkbox" name="an_' + m.user_id + '" value="1"> ' + h(m.name) + "</label>"; }).join("") +
          '</fieldset><div class="knoepfe"><a class="btn btn-outline" href="#/bautagebuch">Abbrechen</a><button class="btn btn-signal">Bericht speichern</button></div></form>';
      }
      var l = await K.liste("berichte", { wo: { art: "bautag" }, sortiere: "datum.desc", limit: 200 }), auf = {};
      (await K.liste("auftraege", { select: "id,nr,titel" })).forEach(function (a) { auf[a.id] = a; });
      return K.kopf("Bautagesberichte", "Tägliche Dokumentation je Baustelle.", '<a class="btn btn-signal" href="#/bautagebuch/neu">Neuer Tagesbericht</a>') +
        (l.length ? '<div class="tabelle"><table><thead><tr><th>Datum</th><th>Auftrag</th><th>Arbeiten</th><th>Team</th><th>Stunden</th><th>Wetter</th></tr></thead><tbody>' + l.map(function (b) {
          var team = (b.anwesende || []).map(K.mitgliedName).filter(Boolean).join(", ");
          return '<tr><td>' + U.datum(b.datum) + "</td><td>" + h(auf[b.auftrag_id] ? auf[b.auftrag_id].nr + " · " + auf[b.auftrag_id].titel : "–") + "</td><td>" + h(b.taetigkeit) +
            (b.behinderungen ? '<br><small>Behinderung: ' + h(b.behinderungen) + "</small>" : "") + "</td><td>" + h(team || "–") + "</td><td>" + U.zahlText(b.arbeitsstunden || 0) + "</td><td>" + h(b.wetter || "–") + (b.temperatur != null ? " · " + U.zahlText(b.temperatur) + " °C" : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : K.leer("Noch keine Bautagesberichte."));
    });
  };
  K.formular.bautag = async function (d) {
    var std = U.zahl(d.arbeitsstunden);
    if (!String(d.arbeit || "").trim()) throw new Error("Bitte die ausgeführten Arbeiten beschreiben.");
    if (std < 0 || std > 1000) throw new Error("Arbeitsstunden müssen zwischen 0 und 1.000 liegen.");
    var anwesende = K.ctx.team.filter(function (m) { return d["an_" + m.user_id]; }).map(function (m) { return m.user_id; });
    var b = await K.neu("berichte", { nr: await K.nr("RB"), art: "bautag", auftrag_id: d.auftrag_id || null, datum: d.datum,
      mitarbeiter: K.ctx.user.id, mitarbeiter_name: K.ctx.ich.name, stunden: 0, arbeitsstunden: std, taetigkeit: d.arbeit.trim(),
      wetter: d.wetter || null, temperatur: d.temperatur === "" ? null : U.zahl(d.temperatur), anwesende: anwesende,
      behinderungen: d.behinderungen || null, lieferungen: d.lieferungen || null, material: [], material_euro: 0, fotos: [], status: "entwurf" });
    if (b.auftrag_id) await K.verlauf("auftrag", b.auftrag_id, "Bautagesbericht " + U.datum(b.datum) + " gespeichert");
    U.toast("Bautagesbericht gespeichert."); K.go("bautagebuch");
  };

  /* ---------- Mängel ---------- */
  V.maengel = async function (id) {
    return mitUpdate(async function () {
      await K.liste("maengel", { select: "id", limit: 1 });
      if (id === "neu") {
        var au = await K.liste("auftraege", { wo: { status: ["geplant", "in_arbeit", "pausiert", "abgeschlossen"] }, sortiere: "nr.desc" });
        return K.kopf("Mangel aufnehmen", "Ort, Beschreibung und Frist dokumentieren.") +
          '<form class="karte formular" data-f="mangelNeu"><div class="raster">' +
          U.feld("titel", "Mangel", "", { pflicht: true }) + U.feld("auftrag_id", "Auftrag", "", { optionen: optionen(au, "– ohne Auftrag –") }) +
          U.feld("ort", "Ort / Raum", "") + U.feld("frist", "Frist zur Behebung", "", { typ: "date" }) +
          U.feld("beschreibung", "Beschreibung", "", { typ: "textarea", breit: true, pflicht: true }) +
          '</div><div class="knoepfe"><a class="btn btn-outline" href="#/maengel">Abbrechen</a><button class="btn btn-signal">Mangel speichern</button></div></form>';
      }
      if (id) {
        var m = await DB.eins("maengel", id); if (!m) return K.leer("Mangel nicht gefunden.");
        var fotos = await Promise.all((m.fotos || []).map(function (p) { return DB.datei.link(p).catch(function () { return ""; }); }));
        return K.kopf(m.titel, (m.ort ? m.ort + " · " : "") + U.datumZeit(m.created_at), '<a class="btn btn-outline" href="#/maengel">Zurück</a>') +
          '<section class="karte"><p>' + h(m.beschreibung).replace(/\n/g, "<br>") + "</p><p>Frist: <b>" + U.datum(m.frist) + "</b> · " + K.status(m.status, statusText) + "</p>" +
          (fotos.filter(Boolean).length ? '<div class="fotos">' + fotos.filter(Boolean).map(function (u) { return '<a href="' + h(u) + '" target="_blank" rel="noopener"><img class="maengel-foto" src="' + h(u) + '" alt="Mangel-Foto" loading="lazy"></a>'; }).join("") + "</div>" : "") +
          '<label class="btn btn-outline klein">Foto hinzufügen<input type="file" accept="image/*" capture="environment" hidden data-mangel-foto="' + h(m.id) + '"></label></section>';
      }
      var l = await K.liste("maengel", { sortiere: "frist.asc" }), au = {};
      (await K.liste("auftraege", { select: "id,nr,titel" })).forEach(function (a) { au[a.id] = a; });
      return K.kopf("Mängel", "Mängel nach Frist verfolgen und Fotos am Auftrag ablegen.", '<a class="btn btn-signal" href="#/maengel/neu">Mangel aufnehmen</a>') +
        (l.length ? '<div class="tabelle"><table><thead><tr><th>Mangel</th><th>Auftrag</th><th>Frist</th><th>Status</th><th></th></tr></thead><tbody>' + l.map(function (x) {
          return '<tr><td><a href="#/maengel/' + x.id + '"><b>' + h(x.titel) + "</b></a>" + (x.ort ? "<br><small>" + h(x.ort) + "</small>" : "") + "</td><td>" + h(au[x.auftrag_id] ? au[x.auftrag_id].nr + " · " + au[x.auftrag_id].titel : "–") + "</td><td>" + U.datum(x.frist) + "</td><td><select data-a-change=\"mangelStatus\" data-id=\"" + x.id + "\">" + Object.keys(statusText).map(function (s) { return '<option value="' + s + '"' + (s === x.status ? " selected" : "") + ">" + statusText[s][0] + "</option>"; }).join("") + "</select></td><td>" + (x.fotos || []).length + " Foto(s)</td></tr>";
        }).join("") + "</tbody></table></div>" : K.leer("Noch keine Mängel erfasst."));
    });
  };
  K.formular.mangelNeu = async function (d) {
    var m = await K.neu("maengel", { titel: d.titel.trim(), auftrag_id: d.auftrag_id || null, ort: d.ort || null,
      frist: d.frist || null, beschreibung: d.beschreibung.trim(), status: "offen", fotos: [], erstellt_von: K.ctx.user.id });
    if (m.auftrag_id) await K.verlauf("auftrag", m.auftrag_id, "Mangel erfasst: " + m.titel);
    U.toast("Mangel gespeichert."); K.go("maengel/" + m.id);
  };
  K.aktion.mangelStatus = async function (el) {
    var patch = { status: el.value, behoben_at: el.value === "behoben" ? new Date().toISOString() : null };
    await DB.aendern("maengel", el.dataset.id, patch); U.toast("Mangelstatus gespeichert."); K.neuLaden();
  };
  document.addEventListener("change", async function (e) {
    var el = e.target.closest("[data-mangel-foto]"); if (!el || !el.files || !el.files.length) return;
    try {
      var m = await DB.eins("maengel", el.dataset.mangelFoto), f = el.files[0];
      if (f.size > 15e6) throw new Error("Das Foto ist zu groß (höchstens 15 MB).");
      var endung = (f.name.match(/\.([a-z0-9]{1,8})$/i) || ["", "img"])[1].toLowerCase();
      var pfad = K.bid() + "/maengel/" + m.id + "/" + Date.now() + "." + endung;
      await DB.datei.hoch(pfad, f); await DB.aendern("maengel", m.id, { fotos: (m.fotos || []).concat([pfad]) });
      U.toast("Foto gespeichert."); K.neuLaden();
    } catch (x) { U.fehler(x); }
  });

  /* ---------- Teams / Kolonnen ---------- */
  V.kolonnen = async function () {
    return mitUpdate(async function () {
      var l = await K.liste("kolonnen", { wo: { aktiv: true }, sortiere: "name.asc" }), mit = await K.liste("kolonnen_mitglieder"), team = K.ctx.team.filter(function (m) { return m.aktiv; });
      return K.kopf("Kolonnen", "Teammitglieder bündeln und gemeinsam in der Plantafel einplanen.") +
        '<form class="karte formular" data-f="kolonneNeu"><h2>Neue Kolonne</h2><div class="raster">' + U.feld("name", "Name", "", { pflicht: true }) + "</div>" +
        '<fieldset class="mitarbeiter"><legend>Mitarbeiter</legend>' + team.map(function (m) { return '<label class="chk"><input type="checkbox" name="k_' + m.user_id + '" value="1"> ' + h(m.name) + "</label>"; }).join("") +
        '</fieldset><div class="knoepfe"><button class="btn btn-signal">Kolonne speichern</button></div></form>' +
        (l.length ? '<div class="karten">' + l.map(function (c) {
          var namen = mit.filter(function (x) { return x.kolonne_id === c.id; }).map(function (x) { return K.mitgliedName(x.user_id); }).filter(Boolean);
          return '<section class="karte"><div class="kopf-zeile"><h2>' + h(c.name) + '</h2><button class="btn btn-outline klein" data-a="kolonneStilllegen" data-id="' + c.id + '">Stilllegen</button></div><p>' + h(namen.join(", ") || "Keine aktiven Mitglieder") + "</p></section>";
        }).join("") + "</div>" : K.leer("Noch keine Kolonnen angelegt."));
    });
  };
  K.formular.kolonneNeu = async function (d) {
    var user = K.ctx.team.filter(function (m) { return m.aktiv && d["k_" + m.user_id]; }).map(function (m) { return m.user_id; });
    if (!user.length) throw new Error("Bitte mindestens ein Teammitglied wählen.");
    var c = await K.neu("kolonnen", { name: d.name.trim(), aktiv: true });
    for (var i = 0; i < user.length; i++) await K.neu("kolonnen_mitglieder", { kolonne_id: c.id, user_id: user[i] });
    U.toast("Kolonne gespeichert."); K.neuLaden();
  };
  K.aktion.kolonneStilllegen = async function (el) {
    if (!(await U.bestaetigen("Kolonne stilllegen? Termine und Teamdaten bleiben erhalten.", "Stilllegen"))) return;
    await DB.aendern("kolonnen", el.dataset.id, { aktiv: false }); U.toast("Kolonne stillgelegt."); K.neuLaden();
  };
  K.aktion.kolonneWahl = async function (el) {
    var f = el.closest("form"); if (!f || !el.value) return;
    var l = await K.liste("kolonnen_mitglieder", { wo: { kolonne_id: el.value } }), ids = l.map(function (x) { return x.user_id; });
    f.querySelectorAll('input[name^="m_"]').forEach(function (x) { x.checked = ids.indexOf(x.name.slice(2)) > -1; });
  };
})();
