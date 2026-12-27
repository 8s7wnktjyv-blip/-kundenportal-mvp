/* =====================================================================
   Kundario – Datenzugriff
   Zwei Wege mit derselben Schnittstelle:
   - Supabase (echter Betrieb): Anmeldung über /auth/v1, Daten über /rest/v1.
     Keine fremde Bibliothek nötig, nur fetch.
   - Testmodus (ohne Server): alles bleibt in diesem Browser. Nur zum Ausprobieren.
   ===================================================================== */
(function () {
  "use strict";
  var CFG = window.KUNDARIO_CONFIG || {};
  var SITZUNG = "kundario-sitzung";
  var lies = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var schreib = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat */ } };
  function Fehler(text, code) { var e = new Error(text); e.code = code; return e; }

  /* ---------------- Supabase über fetch ---------------- */
  function supabase(url, key) {
    url = url.replace(/\/+$/, "");
    var sitzung = lies(SITZUNG), horcher = [];
    function kopf(mitNutzer) {
      var h = { apikey: key, "Content-Type": "application/json" };
      if (mitNutzer && sitzung && sitzung.access_token) h.Authorization = "Bearer " + sitzung.access_token;
      else if (/^eyJ/.test(key)) h.Authorization = "Bearer " + key;   // alte anon-Schlüssel sind JWT
      return h;
    }
    function setze(s) {
      sitzung = s ? { access_token: s.access_token, refresh_token: s.refresh_token, ablauf: Date.now() + ((s.expires_in || 3600) - 60) * 1000, user: s.user } : null;
      schreib(SITZUNG, sitzung); horcher.forEach(function (f) { try { f(sitzung && sitzung.user); } catch (e) { /* weiter */ } });
    }
    async function antwort(r) {
      var t = await r.text(), d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = t; }
      if (!r.ok) {
        var m = (d && (d.msg || d.message || d.error_description || d.error)) || ("Fehler " + r.status);
        throw Fehler(uebersetze(m), d && (d.code || d.error_code) || r.status);
      }
      return d;
    }
    async function frisch() {
      if (!sitzung || !sitzung.refresh_token) return;
      if (Date.now() < sitzung.ablauf) return;
      try {
        var d = await antwort(await holen(url + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: kopf(false), body: JSON.stringify({ refresh_token: sitzung.refresh_token }) }));
        setze(d);
      } catch (e) { if (e.code === "offline") throw e; setze(null); throw Fehler("Bitte melden Sie sich erneut an.", "abgemeldet"); }
    }
    /* Offline: zuletzt geladene Listen bleiben auf dem Gerät lesbar, Schreiben braucht Netz */
    var CACHE = "kundario-offline", cache = lies(CACHE) || {}, cacheTimer;
    function merke(pfad, d) {
      var t = JSON.stringify(d); if (t.length > 400000) return;
      cache[pfad] = { t: Date.now(), d: d }; var k = Object.keys(cache);
      if (k.length > 160) k.sort(function (a, b) { return cache[a].t - cache[b].t; }).slice(0, k.length - 160).forEach(function (x) { delete cache[x]; });
      clearTimeout(cacheTimer); cacheTimer = setTimeout(function () { try { localStorage.setItem(CACHE, JSON.stringify(cache)); } catch (e) { cache = {}; schreib(CACHE, null); } }, 400);
    }
    var netzFehler = function (e) { return e && (e.name === "TypeError" || e.code === "offline"); };
    async function holen(adresse, opt) {
      /* Zeitlimit: Hängt das Netz, gibt es eine ehrliche Meldung statt endlosem Laden. */
      opt = opt || {}; var abbruch = null, timer = null;
      if (window.AbortController && !opt.signal) { abbruch = new AbortController(); opt.signal = abbruch.signal; timer = setTimeout(function () { abbruch.abort(); }, 20000); }
      try { return await fetch(adresse, opt); }
      catch (e) { throw Fehler(e && e.name === "AbortError" ? "Die Verbindung dauert zu lange. Bitte prüfen Sie Ihr Netz und versuchen Sie es erneut." : "Keine Internetverbindung. Bitte später erneut versuchen.", "offline"); }
      finally { if (timer) clearTimeout(timer); }
    }
    async function rest(methode, pfad, body, extra) {
      try { await frisch(); } catch (e) { if (!(netzFehler(e) && methode === "GET" && cache[pfad])) throw e; }
      var h = kopf(true); if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
      try {
        var d = await antwort(await holen(url + "/rest/v1/" + pfad, { method: methode, headers: h, body: body == null ? undefined : JSON.stringify(body) }));
        if (methode === "GET") merke(pfad, d); else api.offline = false;
        if (methode === "GET") api.offline = false;
        return d;
      } catch (e) {
        if (e.code === "offline" && methode === "GET" && cache[pfad]) { api.offline = true; api.offlineStand = cache[pfad].t; return cache[pfad].d; }
        if (e.code === "offline") api.offline = true;
        throw e;
      }
    }
    function filter(f) {
      var q = [];
      Object.keys(f || {}).forEach(function (k) {
        var v = f[k];
        if (v === null) q.push(encodeURIComponent(k) + "=is.null");
        else if (Array.isArray(v)) q.push(encodeURIComponent(k) + "=in.(" + v.map(function (x) { return '"' + String(x).replace(/"/g, "") + '"'; }).join(",") + ")");
        else q.push(encodeURIComponent(k) + "=eq." + encodeURIComponent(v));
      });
      return q;
    }
    // Hash nach Bestätigungs- oder Passwort-Link auswerten
    (function () {
      var h = location.hash.replace(/^#/, ""); if (!/access_token=/.test(h)) return;
      var p = {}; h.split("&").forEach(function (x) { var i = x.indexOf("="); p[decodeURIComponent(x.slice(0, i))] = decodeURIComponent(x.slice(i + 1)); });
      sitzung = { access_token: p.access_token, refresh_token: p.refresh_token, ablauf: Date.now() + ((+p.expires_in || 3600) - 60) * 1000, user: null, typ: p.type };
      schreib(SITZUNG, sitzung); history.replaceState(null, "", location.pathname + location.search + (p.type === "recovery" ? "#passwort-neu" : ""));
    })();

    var api = {
      modus: "supabase", offline: false,
      auth: {
        nutzer: async function () {
          if (!sitzung) return null;
          if (sitzung.user && Date.now() < sitzung.ablauf) return sitzung.user;
          try { await frisch(); var u = await antwort(await holen(url + "/auth/v1/user", { headers: kopf(true) })); sitzung.user = u; schreib(SITZUNG, sitzung); return u; }
          catch (e) { if (e.code === "offline" && sitzung && sitzung.user) return sitzung.user; setze(null); return null; }   // ohne Netz angemeldet bleiben
        },
        registrieren: async function (email, passwort, name) {
          var d = await antwort(await holen(url + "/auth/v1/signup?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", headers: kopf(false), body: JSON.stringify({ email: email, password: passwort, data: { name: name } }) }));
          if (d && d.access_token) { setze(d); return { angemeldet: true }; }
          return { bestaetigen: true };
        },
        anmelden: async function (email, passwort) {
          setze(await antwort(await holen(url + "/auth/v1/token?grant_type=password", { method: "POST", headers: kopf(false), body: JSON.stringify({ email: email, password: passwort }) })));
          return sitzung.user;
        },
        abmelden: async function () { try { await holen(url + "/auth/v1/logout", { method: "POST", headers: kopf(true) }); } catch (e) { /* trotzdem */ } cache = {}; schreib(CACHE, null); schreib("kundario-warteschlange", null); setze(null); },
        passwortVergessen: async function (email) {
          await antwort(await holen(url + "/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", headers: kopf(false), body: JSON.stringify({ email: email }) }));
        },
        /* Bestätigungs-E-Mail erneut anfordern (z. B. wenn keine ankam oder der Link abgelaufen ist) */
        bestaetigungSenden: async function (email) {
          if (!/@/.test(String(email || ""))) throw Fehler("Bitte die E-Mail-Adresse eingeben, mit der das Konto angelegt wurde.", "email");
          await antwort(await holen(url + "/auth/v1/resend?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", headers: kopf(false), body: JSON.stringify({ type: "signup", email: email }) }));
        },
        passwortSetzen: async function (pw) { await frisch(); await antwort(await holen(url + "/auth/v1/user", { method: "PUT", headers: kopf(true), body: JSON.stringify({ password: pw }) })); },
        beiAenderung: function (f) { horcher.push(f); }
      },
      liste: function (tabelle, o) {
        o = o || {}; var q = ["select=" + encodeURIComponent(o.select || "*")].concat(filter(o.wo));
        if (o.suche && o.suche.q) {   // Volltext light: jedes Wort muss in einem der Felder vorkommen
          String(o.suche.q).trim().split(/\s+/).slice(0, 5).forEach(function (w) {
            w = w.replace(/[(),*.:]/g, ""); if (!w) return;
            q.push("or=" + encodeURIComponent("(" + o.suche.felder.map(function (f) { return f + ".ilike.*" + w + "*"; }).join(",") + ")"));
          });
        }
        if (o.sortiere) q.push("order=" + encodeURIComponent(o.sortiere));
        if (o.limit) q.push("limit=" + o.limit);
        return rest("GET", tabelle + "?" + q.join("&"));
      },
      eins: async function (tabelle, id) { var d = await rest("GET", tabelle + "?select=*&id=eq." + encodeURIComponent(id)); return d && d[0] || null; },
      neu: async function (tabelle, obj) { var d = await rest("POST", tabelle, obj, { Prefer: "return=representation" }); return Array.isArray(d) ? d[0] : d; },
      melden: async function (tabelle, obj) { await rest("POST", tabelle, obj, { Prefer: "return=minimal" }); },
      viele: async function (tabelle, liste, konflikt, fortschritt) {   // in Paketen zu 500, bei gleichem Schlüssel aktualisieren
        for (var i = 0; i < liste.length; i += 500) {
          await rest("POST", tabelle + (konflikt ? "?on_conflict=" + konflikt : ""), liste.slice(i, i + 500), { Prefer: (konflikt ? "resolution=merge-duplicates," : "") + "return=minimal" });
          if (fortschritt) fortschritt(Math.min(liste.length, i + 500), liste.length);
        }
        return liste.length;
      },
      funktion: async function (name, daten) {   // Supabase Edge Function aufrufen (z. B. E-Mail-Versand)
        await frisch();
        return antwort(await holen(url + "/functions/v1/" + name, { method: "POST", headers: kopf(true), body: JSON.stringify(daten) }));
      },
      aendern: async function (tabelle, id, patch) { var d = await rest("PATCH", tabelle + "?id=eq." + encodeURIComponent(id), patch, { Prefer: "return=representation" }); if (!d || !d.length) throw Fehler("Keine Berechtigung oder Eintrag nicht gefunden."); return d[0]; },
      loeschen: async function (tabelle, id) { var d = await rest("DELETE", tabelle + "?id=eq." + encodeURIComponent(id), null, { Prefer: "return=representation" }); if (!d || !d.length) throw Fehler("Löschen ist nur für Geschäftsführung und Büro erlaubt."); },
      rpc: function (fn, args) { return rest("POST", "rpc/" + fn, args || {}); },
      mitgliedAendern: async function (b, u, patch) { var d = await rest("PATCH", "mitglieder?betrieb_id=eq." + encodeURIComponent(b) + "&user_id=eq." + encodeURIComponent(u), patch, { Prefer: "return=representation" }); if (!d || !d.length) throw Fehler("Nur die Geschäftsführung darf Rollen ändern."); return d[0]; },
      datei: {
        hoch: async function (pfad, file) {
          await frisch();
          var h = kopf(true); h["Content-Type"] = file.type || "application/octet-stream"; h["x-upsert"] = "false";
          await antwort(await holen(url + "/storage/v1/object/dokumente/" + pfad.split("/").map(encodeURIComponent).join("/"), { method: "POST", headers: h, body: file }));
          return pfad;
        },
        link: async function (pfad) {
          var d = await antwort(await holen(url + "/storage/v1/object/sign/dokumente/" + pfad.split("/").map(encodeURIComponent).join("/"), { method: "POST", headers: kopf(true), body: JSON.stringify({ expiresIn: 600 }) }));
          return url + "/storage/v1" + d.signedURL;
        }
      }
    };
    return api;
  }

  /* ---------------- Testmodus im Browser ---------------- */
  function lokal() {
    var DB = "kundario-testdaten", data = lies(DB) || { users: [], tabellen: {} }, horcher = [];
    var sitzung = lies(SITZUNG);
    var speichere = function () { schreib(DB, data); };
    var uuid = function () { return (crypto.randomUUID ? crypto.randomUUID() : "x" + Date.now().toString(16) + Math.random().toString(16).slice(2)); };
    var token = function () { var a = new Uint8Array(18); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); };
    var T = function (n) { return data.tabellen[n] || (data.tabellen[n] = []); };
    var ich = function () { return sitzung && sitzung.user; };
    function mitglied(b) { var u = ich(); return u && T("mitglieder").filter(function (m) { return m.betrieb_id === b && m.user_id === u.id && m.aktiv; })[0]; }
    var FIN = ["rechnungen", "uebergaben", "zahlungen", "nachrichten", "ablauf_laeufe", "ausgaben", "kontostaende", "kasse"], VERTR = ["angebote"];
    var istBetreiber = function () { var u = ich(); return !!u && (data.betreiber || []).indexOf(u.id) > -1; };
    var PARTNER_T = ["partner", "partner_meldungen", "vertraege"];
    function darfPartner(tabelle, zeile, aktion) {   // wie Update 011
      if (istBetreiber()) return true; var u = ich(); if (!u) return false;
      if (tabelle === "partner") return aktion === "lesen" && zeile.user_id === u.id;
      if (tabelle === "partner_meldungen") { var pa = T("partner").filter(function (x) { return x.id === zeile.partner_id && x.user_id === u.id; })[0]; if (!pa) return false; if (aktion === "lesen") return true; return aktion === "neu" && pa.aktiv && zeile.quelle === "meldung" && zeile.status === "offen" && !zeile.betrieb_id; }
      return false;
    }
    function darf(tabelle, zeile, aktion) {
      if (PARTNER_T.indexOf(tabelle) > -1) return darfPartner(tabelle, zeile, aktion);
      var bid = tabelle === "betriebe" ? zeile.id : zeile.betrieb_id, m = mitglied(bid); if (!m) return false;
      if (tabelle === "belege") return aktion === "neu" || m.rolle === "gf" || m.rolle === "buero";   // jeder darf einreichen, nur Büro sieht
      if (FIN.indexOf(tabelle) > -1) return m.rolle === "gf" || m.rolle === "buero";
      if (VERTR.indexOf(tabelle) > -1) return m.rolle !== "monteur";
      if (tabelle === "betriebe" || tabelle === "einladungen") return aktion === "lesen" || m.rolle === "gf";
      if (tabelle === "mitglieder") return aktion === "lesen" || m.rolle === "gf";
      if (tabelle === "kolonnen" || tabelle === "kolonnen_mitglieder") return aktion === "lesen" || m.rolle === "gf" || m.rolle === "buero";
      if (tabelle === "mieter_meldungen") return aktion === "lesen" || (aktion === "aendern" && (m.rolle === "gf" || m.rolle === "buero"));
      if (tabelle === "baustellen_chat") return aktion === "lesen" || aktion === "neu";
      if (aktion === "loeschen") return m.rolle === "gf" || m.rolle === "buero";
      return true;
    }
    var STANDARD = {
      betriebe: { stundensatz: 64, mwst: 19, zahlungsziel_tage: 14, angebot_gueltig_tage: 30, nachfass_tage: [3, 7, 14], nachfassen_automatisch: false, zaehler: {} },
      anfragen: { status: "neu", kanal: "telefon", rueckruf: false, rueckruf_zeitfenster: null }, kunden: { art: "privat", bewertung_ok: true, ansprechpartner_liste: [] },
      angebote: { status: "entwurf", positionen: [], mwst: 19, netto: 0, brutto: 0, erinnert: 0, steuerfall: "normal", portal_aktiv: true, wettbewerber_preis: null }, auftraege: { status: "geplant", wert_netto: 0, kalk: {}, portal_aktiv: true },
      termine: { art: "ausfuehrung", mitarbeiter: [], kunde_sichtbar: true }, aufgaben: { erledigt: false }, berichte: { art: "regie", status: "entwurf", stunden: 0, arbeitsstunden: 0, anwesende: [], material: [], material_euro: 0, zusatzleistung: false, fotos: [] }, maengel: { status: "offen", fotos: [] }, kolonnen: { aktiv: true }, kolonnen_mitglieder: {}, 
      rechnungen: { status: "entwurf", art: "rechnung", positionen: [], mwst: 19, netto: 0, brutto: 0, mahnstufe: 0, steuerfall: "normal", lohn_netto: 0, portal_aktiv: true, zahlungslink: null, zahlungslink_aktiv: false }, material: { status: "warenkorb", einheit: "Stk.", menge: 1 },
      nachrichten: { status: "freigabe", kanal: "email" }, ablauf_laeufe: { status: "freigabe", versuche: 1, protokoll: [] }, dokumente: { kunde_sichtbar: false }, aufmasse: { daten: {} }, partner: { art: "vertrieb", aktiv: true }, partner_meldungen: { quelle: "meldung", status: "offen" }, vertraege: { tarif: "Grundpreis", einrichtung: 750, monatsbeitrag: 249, bezahlt: [] }, objekte: { einheiten: 1 }, anlagen: {}, fristen: { status: "offen", grundlage: "eigen" }, mieter_meldungen: { status: "neu" }, 
      artikel: { typ: "leistung", einheit: "Stk.", preis: 0, aktiv: true }, vorlagen: { positionen: [] }, zeiten: { art: "arbeit", pause_min: 0 }, wartungen: { intervall_monate: 12, aktiv: true }, protokolle: { werte: {} }, lager: { einheit: "Stk.", bestand: 0, ort: "Lager" }, ausgaben: { wiederholung: "einmalig" }, kontostaende: {}, belege: { status: "offen", netto: 0, ust: 0, brutto: 0, steuer13b: false }, kasse: { ust_satz: 0 }
    };
    function kasseNeu(r) {   // wie der Datenbank-Trigger: fortlaufend, nie negativ, Storno übernimmt Werte
      var alle = T("kasse").filter(function (x) { return x.betrieb_id === r.betrieb_id; });
      var lok = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      if (r.datum && r.datum > lok) throw Fehler("Kassenbuchungen dürfen nicht in der Zukunft liegen.");
      if (r.storno_von) { var o = alle.filter(function (x) { return x.id === r.storno_von; })[0]; if (!o) throw Fehler("Zu stornierende Buchung nicht gefunden."); if (o.storno_von) throw Fehler("Eine Storno-Buchung kann nicht storniert werden."); if (alle.some(function (x) { return x.storno_von === o.id; })) throw Fehler("Diese Buchung ist schon storniert."); ["art", "betrag", "ust_satz", "kategorie", "rechnung_id"].forEach(function (k) { r[k] = o[k]; }); }
      var w = function (x) { return (x.storno_von ? -1 : 1) * (["einnahme", "einlage", "von_bank"].indexOf(x.art) > -1 ? +x.betrag : -x.betrag); };
      var bestand = alle.reduce(function (s, x) { return s + w(x); }, 0);
      if (Math.round((bestand + w(r)) * 100) < 0) throw Fehler("Der Kassenbestand darf nicht negativ werden (Bestand " + bestand.toFixed(2).replace(".", ",") + " €).");
      r.nr = alle.reduce(function (m, x) { return Math.max(m, x.nr); }, 0) + 1; r.datum = r.datum || lok; r.erstellt_von = ich().id;
    }
    // Wie Migration 018: ein gesetzter Bestand wird zur Bewegung – beim Anlegen
    // „Anfangsbestand“, beim Ändern „Korrektur“. So bleibt der Bestand immer die
    // Summe der Bewegungen, und die erste Entnahme scheitert nicht mehr.
    function lagerBestandBewegen(r, anlegen) {
      var stand = T("lager_bewegungen").filter(function (x) { return x.lager_id === r.id; })
        .reduce(function (s, x) { return s + (x.art === "abgang" ? -x.menge : +x.menge); }, 0);
      var soll = +r.bestand || 0, unterschied = Math.round((soll - stand) * 100) / 100;
      if (!unterschied) { r.bestand = Math.round(stand * 100) / 100; return; }
      if (soll < 0) throw Fehler("Der Bestand darf nicht negativ werden.");
      T("lager_bewegungen").push({ id: uuid(), created_at: new Date().toISOString(), betrieb_id: r.betrieb_id, lager_id: r.id,
        art: unterschied > 0 ? (anlegen ? "zugang" : "korrektur") : "abgang", menge: Math.abs(unterschied),
        grund: anlegen ? "Anfangsbestand" : "Korrektur", auftrag_id: null, beleg: null, erstellt_von: ich() && ich().id });
      r.bestand = Math.round((stand + unterschied) * 100) / 100;
    }
    var MIT_TOKEN = ["angebote", "auftraege", "rechnungen"];
    function passt(z, wo) { return Object.keys(wo || {}).every(function (k) { var v = wo[k]; if (v === null) return z[k] == null; if (Array.isArray(v)) return v.indexOf(z[k]) > -1; return String(z[k]) === String(v); }); }
    var heute = function () { return new Date().toISOString().slice(0, 10); };
    async function warte() { data = lies(DB) || data; return new Promise(function (r) { setTimeout(r, 0); }); }   // immer frisch lesen (mehrere Tabs)

    var api = {
      modus: "lokal",
      auth: {
        nutzer: async function () { return ich() || null; },
        registrieren: async function (email, pw, name) {
          email = String(email).toLowerCase().trim();
          if (data.users.some(function (u) { return u.email === email; })) throw Fehler("Diese E-Mail ist schon registriert.");
          if (String(pw).length < 8) throw Fehler("Das Passwort muss mindestens 8 Zeichen haben.");
          var u = { id: uuid(), email: email, pw: pw, user_metadata: { name: name } }; data.users.push(u); speichere();
          sitzung = { user: { id: u.id, email: u.email, user_metadata: u.user_metadata } }; schreib(SITZUNG, sitzung); horcher.forEach(function (f) { f(sitzung.user); });
          return { angemeldet: true };
        },
        anmelden: async function (email, pw) {
          email = String(email).toLowerCase().trim();
          var u = data.users.filter(function (x) { return x.email === email && x.pw === pw; })[0];
          if (!u) throw Fehler("E-Mail oder Passwort ist falsch.");
          sitzung = { user: { id: u.id, email: u.email, user_metadata: u.user_metadata } }; schreib(SITZUNG, sitzung); horcher.forEach(function (f) { f(sitzung.user); }); return sitzung.user;
        },
        abmelden: async function () { sitzung = null; schreib(SITZUNG, null); horcher.forEach(function (f) { f(null); }); },
        passwortVergessen: async function () { throw Fehler("Im Testmodus gibt es keinen E-Mail-Versand."); },
        passwortSetzen: async function (pw) { var u = data.users.filter(function (x) { return x.id === ich().id; })[0]; u.pw = pw; speichere(); },
        beiAenderung: function (f) { horcher.push(f); }
      },
      liste: async function (tabelle, o) {
        await warte(); o = o || {};
        var z = T(tabelle).filter(function (r) { return darf(tabelle, r, "lesen") && passt(r, o.wo); });
        if (o.suche && o.suche.q) { var ws = String(o.suche.q).toLowerCase().trim().split(/\s+/); z = z.filter(function (r) { return ws.every(function (w) { return o.suche.felder.some(function (f) { return String(r[f] || "").toLowerCase().indexOf(w) > -1; }); }); }); }
        if (o.sortiere) { var p = o.sortiere.split("."), f = p[0], ab = p[1] === "desc"; z = z.slice().sort(function (a, b) { var x = a[f], y = b[f]; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * (ab ? -1 : 1); }); }
        if (o.limit) z = z.slice(0, o.limit);
        return JSON.parse(JSON.stringify(z));
      },
      eins: async function (tabelle, id) { var r = (await api.liste(tabelle, { wo: { id: id } }))[0]; return r || null; },
      melden: async function (tabelle, obj) { return api.neu(tabelle, obj); },
      viele: async function (tabelle, liste, konflikt) {   // Massen-Import, bei gleichem Schlüssel aktualisieren
        if (tabelle === "baustellen_chat") throw Fehler("Chat-Nachrichten sind unveränderlich.");
        var keys = konflikt ? konflikt.split(",") : null, n = 0;
        for (var i = 0; i < liste.length; i++) {
          var o = liste[i], alt = keys ? T(tabelle).filter(function (x) { return keys.every(function (k) { return x[k] != null && x[k] === o[k]; }); })[0] : null;
          if (alt) { if (!darf(tabelle, alt, "aendern")) throw Fehler("Keine Berechtigung."); Object.assign(alt, JSON.parse(JSON.stringify(o))); }
          else { var r = Object.assign({ id: uuid(), created_at: new Date().toISOString() }, JSON.parse(JSON.stringify(STANDARD[tabelle] || {})), o); if (!darf(tabelle, r, "neu")) throw Fehler("Keine Berechtigung."); T(tabelle).push(r); }
          n++;
        }
        speichere(); return n;
      },
      neu: async function (tabelle, obj) {
        await warte(); obj = Object.assign({}, obj || {});
        if (tabelle === "baustellen_chat") {
          var chatText = String(obj.text || "").trim(), chatAuftrag = T("auftraege").filter(function (x) { return x.id === obj.auftrag_id && x.betrieb_id === obj.betrieb_id; })[0];
          if (!mitglied(obj.betrieb_id) || !chatAuftrag) throw Fehler("Chat-Nachricht benötigt einen Auftrag aus Ihrem Betrieb.");
          if (obj.user_id && obj.user_id !== ich().id) throw Fehler("Sie können keine Nachricht im Namen eines anderen Teammitglieds senden.");
          if (!chatText || chatText.length > 4000) throw Fehler("Bitte eine Nachricht mit höchstens 4.000 Zeichen eingeben.");
          obj.user_id = ich().id; obj.text = chatText; obj.created_at = new Date().toISOString();
        }
        var r = Object.assign({ id: uuid(), created_at: new Date().toISOString() }, JSON.parse(JSON.stringify(STANDARD[tabelle] || {})), obj);
        if (MIT_TOKEN.indexOf(tabelle) > -1 && !r.portal_token) r.portal_token = token();
        if (tabelle === "einladungen" && !r.token) r.token = token();
        if (tabelle === "objekte" && !r.mieter_melde_token) r.mieter_melde_token = token();
        if (!darf(tabelle, r, "neu")) throw Fehler("Keine Berechtigung.");
        if (tabelle === "kasse") kasseNeu(r);
        if (tabelle === "lager") lagerBestandBewegen(r, true);
        T(tabelle).push(r); speichere(); return JSON.parse(JSON.stringify(r));
      },
      aendern: async function (tabelle, id, patch) {
        await warte();
        if (tabelle === "baustellen_chat") throw Fehler("Chat-Nachrichten sind unveränderlich.");
        if (tabelle === "kasse") throw Fehler("Kassenbuchungen können nicht geändert werden. Bitte stornieren.");
        var r = T(tabelle).filter(function (x) { return x.id === id; })[0];
        if (!r || !darf(tabelle, r, "aendern")) throw Fehler("Keine Berechtigung oder Eintrag nicht gefunden.");
        Object.assign(r, JSON.parse(JSON.stringify(patch)));
        if (tabelle === "lager" && Object.prototype.hasOwnProperty.call(patch || {}, "bestand")) lagerBestandBewegen(r, false);
        speichere(); return JSON.parse(JSON.stringify(r));
      },
      loeschen: async function (tabelle, id) {
        await warte();
        if (tabelle === "baustellen_chat") throw Fehler("Chat-Nachrichten sind unveränderlich.");
        if (tabelle === "kasse") throw Fehler("Kassenbuchungen können nicht gelöscht werden. Bitte stornieren.");
        var r = T(tabelle).filter(function (x) { return x.id === id; })[0];
        if (!r || !darf(tabelle, r, "loeschen")) throw Fehler("Löschen ist nur für Geschäftsführung und Büro erlaubt.");
        data.tabellen[tabelle] = T(tabelle).filter(function (x) { return x !== r; }); speichere();
      },
      rpc: async function (fn, a) {
        await warte(); a = a || {}; var u = ich();
        if (fn === "betrieb_anlegen") {
          if (!u) throw Fehler("Nicht angemeldet");
          if (T("mitglieder").some(function (m) { return m.user_id === u.id; })) throw Fehler("Sie gehören bereits zu einem Betrieb");
          var b = Object.assign({ id: uuid(), name: a.p_name, gewerk: a.p_gewerk, inhaber: a.p_inhaber, email: u.email, anfrage_token: token(), created_at: new Date().toISOString() }, JSON.parse(JSON.stringify(STANDARD.betriebe)));
          T("betriebe").push(b); T("mitglieder").push({ betrieb_id: b.id, user_id: u.id, rolle: "gf", name: a.p_inhaber || u.email, email: u.email, aktiv: true, wochenstunden_soll: 40 }); speichere(); return b.id;
        }
        if (fn === "portal_mieter_objekt") {
          var mo = T("objekte").filter(function (x) { return x.mieter_melde_token && x.mieter_melde_token === a.p_token && String(a.p_token || "").length >= 24; })[0];
          if (!mo) return null;
          var mb = T("betriebe").filter(function (x) { return x.id === mo.betrieb_id; })[0] || {};
          return { objekt: { name: mo.name }, betrieb: { name: mb.name } };
        }
        if (fn === "portal_mieter_meldung_einreichen") {
          var mt = String(a.p_token || ""), mobj = T("objekte").filter(function (x) { return x.mieter_melde_token === mt && mt.length >= 24; })[0];
          if (!mobj) throw Fehler("Melde-Link ungültig");
          var trim = function (v) { return String(v == null ? "" : v).trim(); }, titel = trim(a.p_titel), ort = trim(a.p_ort), beschreibung = trim(a.p_beschreibung);
          if (titel.length < 3 || titel.length > 160 || ort.length > 120 || beschreibung.length < 3 || beschreibung.length > 3000) throw Fehler("Bitte Betreff und eine kurze Beschreibung angeben; die Angaben sind zu lang oder zu kurz.");
          var grenze = Date.now() - 10 * 60 * 1000;
          if (T("mieter_meldungen").filter(function (x) { return x.objekt_id === mobj.id && new Date(x.created_at).getTime() > grenze; }).length >= 10) throw Fehler("Für dieses Objekt sind gerade viele Meldungen eingegangen. Bitte später erneut versuchen oder die Hausverwaltung anrufen.");
          var mm = { id: uuid(), created_at: new Date().toISOString(), betrieb_id: mobj.betrieb_id, objekt_id: mobj.id, titel: titel, ort: ort || null, beschreibung: beschreibung, status: "neu", bearbeitet_at: null };
          T("mieter_meldungen").push(mm); speichere(); return mm.id;
        }
        if (fn === "mieter_melde_token_erneuern") {
          var mo2 = T("objekte").filter(function (x) { return x.id === a.p_objekt; })[0], mit2 = mo2 && mitglied(mo2.betrieb_id);
          if (!mo2 || !mit2 || ["gf", "buero"].indexOf(mit2.rolle) < 0) throw Fehler("Nur Geschäftsführung oder Büro dürfen den QR-Link erneuern");
          mo2.mieter_melde_token = token(); speichere(); return mo2.mieter_melde_token;
        }
        if (fn === "portal_betrieb" || fn === "anfrage_einreichen") {   // wie in der Datenbank (Update 009)
          var bb = T("betriebe").filter(function (y) { return y.anfrage_token && y.anfrage_token === a.p_token && String(a.p_token).length >= 24 && y.gewerk !== "Hausverwaltung"; })[0];
          if (fn === "portal_betrieb") return bb ? { name: bb.name, gewerk: bb.gewerk, ort: bb.ort, telefon: bb.telefon, email: bb.email } : null;
          if (!bb) throw Fehler("Anfrage-Link ungültig");
          var tr = function (v) { return String(v == null ? "" : v).trim(); };
          if (!tr(a.p_name) || a.p_name.length > 120) throw Fehler("Bitte einen Namen angeben");
          if (!tr(a.p_email) && !tr(a.p_telefon)) throw Fehler("Bitte E-Mail oder Telefon angeben");
          if (tr(a.p_email) && (a.p_email.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(tr(a.p_email)))) throw Fehler("E-Mail-Adresse prüfen");
          if (!tr(a.p_betreff) || a.p_betreff.length > 200 || tr(a.p_text).length > 5000 || tr(a.p_ort).length > 300 || tr(a.p_telefon).length > 50) throw Fehler("Angaben zu lang oder Betreff fehlt");
          var std = Date.now() - 36e5; if (T("anfragen").filter(function (y) { return y.betrieb_id === bb.id && y.kanal === "formular" && new Date(y.created_at).getTime() > std; }).length >= 20) throw Fehler("Gerade sind sehr viele Anfragen eingegangen. Bitte später erneut versuchen oder anrufen.");
          var kk = tr(a.p_email) ? T("kunden").filter(function (y) { return y.betrieb_id === bb.id && String(y.email || "").toLowerCase() === tr(a.p_email).toLowerCase(); })[0] : null;
          var adr = /^(.+?),\s*(\d{5})\s+(.+)$/.exec(tr(a.p_ort));
          if (!kk) { kk = Object.assign({ id: uuid(), created_at: new Date().toISOString() }, JSON.parse(JSON.stringify(STANDARD.kunden)), { betrieb_id: bb.id, art: ["privat", "firma", "hausverwaltung"].indexOf(a.p_art) > -1 ? a.p_art : "privat", name: tr(a.p_name), email: tr(a.p_email) || null, telefon: tr(a.p_telefon) || null, strasse: adr ? adr[1].trim() : null, plz: adr ? adr[2] : null, ort: adr ? adr[3].trim() : (tr(a.p_ort) || null), quelle: "Anfrage-Link" }); T("kunden").push(kk); }
          T("anfragen").push(Object.assign({ id: uuid(), created_at: new Date().toISOString() }, JSON.parse(JSON.stringify(STANDARD.anfragen)), { betrieb_id: bb.id, kunde_id: kk.id, kanal: "formular", betreff: tr(a.p_betreff), beschreibung: tr(a.p_text) || null, ort: tr(a.p_ort) || null, status: "neu" }));
          speichere(); return { betrieb: bb.name };
        }
        if (fn === "ist_betreiber") return istBetreiber();
        if (fn === "testbetreiber_werden") { if (!u) throw Fehler("Nicht angemeldet"); data.betreiber = (data.betreiber || []).concat([u.id]); speichere(); return true; }   // nur im Testmodus
        if (fn === "ich_partner") {
          if (!u) return null; T("partner").forEach(function (x) { if (!x.user_id && x.aktiv && String(x.email).toLowerCase() === String(u.email).toLowerCase()) x.user_id = u.id; }); speichere();
          var pp = T("partner").filter(function (x) { return x.user_id === u.id && x.aktiv; })[0]; return pp ? { id: pp.id, name: pp.name, code: pp.code, art: pp.art } : null;
        }
        if (fn === "partner_code_setzen") {
          var mm = mitglied(a.p_betrieb); if (!mm || mm.rolle !== "gf") throw Fehler("Nur die Geschäftsführung");
          var be = T("betriebe").filter(function (x) { return x.id === a.p_betrieb; })[0]; if (be.partner_code || Date.now() - new Date(be.created_at).getTime() > 7 * 864e5) return false;
          var pc = T("partner").filter(function (x) { return x.code === String(a.p_code || "").trim().toUpperCase() && x.aktiv; })[0]; if (!pc) return false;
          be.partner_code = pc.code; T("partner_meldungen").push(Object.assign({ id: uuid(), am: new Date().toISOString() }, { partner_id: pc.id, betrieb_name: be.name, ort: be.ort || null, quelle: "link", status: "offen", betrieb_id: be.id })); speichere(); return true;
        }
        if (fn === "partner_uebersicht") {
          var ich0 = T("partner").filter(function (x) { return u && x.user_id === u.id; })[0]; if (!ich0) return [];
          return T("partner_meldungen").filter(function (m) { return m.partner_id === ich0.id; }).sort(function (x, y) { return x.am < y.am ? 1 : -1; }).map(function (m) {
            var v = T("vertraege").filter(function (y) { return m.betrieb_id && y.betrieb_id === m.betrieb_id; })[0];
            return { id: m.id, betrieb_name: m.betrieb_name, ort: m.ort, quelle: m.quelle, am: m.am, status: m.status, grund: m.grund, vertrag: m.status === "angenommen" && v ? { beginn: v.beginn, einrichtung: v.einrichtung, monatsbeitrag: v.monatsbeitrag, gekuendigt_am: v.gekuendigt_am, bezahlt: (v.bezahlt || []).slice(0, 2), provision_bezahlt_am: v.provision_bezahlt_am } : null };
          });
        }
        if (fn === "betreiber_betriebe") { if (!istBetreiber()) throw Fehler("Nur für den Betreiber"); return T("betriebe").map(function (b0) { return { id: b0.id, name: b0.name, gewerk: b0.gewerk, ort: b0.ort, created_at: b0.created_at, partner_code: b0.partner_code || null, loeschung_beantragt_am: b0.loeschung_beantragt_am || null }; }); }
        if (fn === "loeschung_beantragen") {   // wie Update 012: nur die Geschäftsführung
          var mg = mitglied(a.p_betrieb); if (!mg || mg.rolle !== "gf") throw Fehler("Nur die Geschäftsführung");
          var bl = T("betriebe").filter(function (x) { return x.id === a.p_betrieb; })[0]; bl.loeschung_beantragt_am = a.p_an ? new Date().toISOString() : null; speichere(); return bl.loeschung_beantragt_am;
        }
        if (fn === "einladung_annehmen") {
          var i = T("einladungen").filter(function (x) { return x.token === a.p_token && !x.angenommen_at; })[0];
          if (!i) throw Fehler("Einladung ungültig oder schon verwendet");
          if (i.email.toLowerCase() !== u.email) throw Fehler("Die Einladung gilt für eine andere E-Mail-Adresse");
          T("mitglieder").push({ betrieb_id: i.betrieb_id, user_id: u.id, rolle: i.rolle, name: i.name, email: u.email, aktiv: true, wochenstunden_soll: 40 }); i.angenommen_at = new Date().toISOString(); speichere(); return i.betrieb_id;
        }
        if (fn === "naechste_nr") {
          if (!mitglied(a.p_betrieb)) throw Fehler("Kein Zugriff");
          var bb = T("betriebe").filter(function (x) { return x.id === a.p_betrieb; })[0], j = new Date().getFullYear(), s = a.p_art + "-" + j;
          bb.zaehler[s] = (bb.zaehler[s] || 0) + 1; speichere(); return s + "-" + ("000" + bb.zaehler[s]).slice(-4);
        }
        var betriebVon = function (id) { var x = T("betriebe").filter(function (y) { return y.id === id; })[0] || {}; return { name: x.name, telefon: x.telefon, email: x.email, strasse: x.strasse, plz: x.plz, ort: x.ort, ust_id: x.ust_id, steuernummer: x.steuernummer, bank: x.bank, iban: x.iban, bic: x.bic, logo: x.logo, kleinunternehmer: x.kleinunternehmer }; };
        var kundeVon = function (id) { var x = T("kunden").filter(function (y) { return y.id === id; })[0] || {}; return { name: x.name, anrede: x.anrede, ansprechpartner: x.ansprechpartner, strasse: x.strasse, plz: x.plz, ort: x.ort, ust_id: x.ust_id }; };
        if (fn === "portal_angebot") {
          var an = T("angebote").filter(function (x) { return x.portal_token === a.p_token && x.portal_aktiv !== false && ["gesendet", "angenommen", "abgelehnt"].indexOf(x.status) > -1; })[0]; if (!an) return null;
          return { angebot: an, kunde: kundeVon(an.kunde_id), betrieb: betriebVon(an.betrieb_id) };
        }
        if (fn === "portal_angebot_antwort") {
          var x = T("angebote").filter(function (y) { return y.portal_token === a.p_token && y.portal_aktiv !== false; })[0];
          if (!x) throw Fehler("Link ungültig"); if (x.status !== "gesendet") throw Fehler("Dieses Angebot wurde bereits beantwortet");
          if (x.gueltig_bis && x.gueltig_bis < heute()) throw Fehler("Das Angebot ist abgelaufen. Bitte melden Sie sich beim Betrieb.");
          if (a.p_annehmen) {
            if (!String(a.p_name || "").trim() || !a.p_unterschrift) throw Fehler("Bitte Name und Unterschrift angeben");
            Object.assign(x, { status: "angenommen", angenommen_at: new Date().toISOString(), angenommen_name: a.p_name.trim(), unterschrift: a.p_unterschrift });
            T("verlauf").push({ id: uuid(), betrieb_id: x.betrieb_id, bezug_typ: "angebot", bezug_id: x.id, text: "Angebot " + x.nr + " im Kundenportal angenommen von " + a.p_name.trim(), created_at: new Date().toISOString() });
            if (x.anfrage_id) { var aa = T("anfragen").filter(function (y) { return y.id === x.anfrage_id; })[0]; if (aa) aa.status = "gewonnen"; }
          } else {
            Object.assign(x, { status: "abgelehnt", ablehngrund: (a.p_grund || "").slice(0, 500) });
            T("verlauf").push({ id: uuid(), betrieb_id: x.betrieb_id, bezug_typ: "angebot", bezug_id: x.id, text: "Angebot " + x.nr + " im Kundenportal abgelehnt" + (a.p_grund ? ": " + a.p_grund.slice(0, 200) : ""), created_at: new Date().toISOString() });
          }
          speichere(); return x.status;
        }
        if (fn === "portal_auftrag") {
          var au = T("auftraege").filter(function (y) { return y.portal_token === a.p_token && y.portal_aktiv !== false; })[0]; if (!au) return null;
          return { auftrag: au, kunde: kundeVon(au.kunde_id), betrieb: betriebVon(au.betrieb_id),
            termine: T("termine").filter(function (t) { return t.auftrag_id === au.id && t.kunde_sichtbar; }),
            rechnungen: T("rechnungen").filter(function (r) { return r.auftrag_id === au.id && r.status !== "entwurf" && r.portal_aktiv !== false; }).map(function (r) { return { nr: r.nr, datum: r.datum, faellig: r.faellig, brutto: r.brutto, status: r.status, token: r.portal_token }; }),
            berichte: T("berichte").filter(function (r) { return r.auftrag_id === au.id && r.status !== "entwurf"; }) };
        }
        if (fn === "portal_rechnung") {
          var re = T("rechnungen").filter(function (y) { return y.portal_token === a.p_token && y.portal_aktiv !== false && y.status !== "entwurf"; })[0]; if (!re) return null;
          var bez = T("zahlungen").filter(function (z) { return z.rechnung_id === re.id; }).reduce(function (s, z) { return s + (+z.betrag); }, 0);
          return { rechnung: Object.assign({}, re, { bezahlt: bez }), kunde: kundeVon(re.kunde_id), betrieb: betriebVon(re.betrieb_id) };
        }
        if (fn === "meine_funktionen") return null;   // Testmodus: alles freigeschaltet
        if (fn === "rechnung_stellen") {              // wie Migration 015, nur im Browser
          var rs = T("rechnungen").filter(function (x) { return x.id === a.p_rechnung; })[0];
          if (!rs) throw Fehler("Rechnung nicht gefunden");
          var ms = mitglied(rs.betrieb_id); if (!ms || ["gf", "buero"].indexOf(ms.rolle) < 0) throw Fehler("Für Rechnungen fehlt die Berechtigung");
          if (rs.status !== "entwurf") throw Fehler("Diese Rechnung ist bereits gestellt.");
          var bs = T("betriebe").filter(function (x) { return x.id === rs.betrieb_id; })[0];
          var ks = T("kunden").filter(function (x) { return x.id === rs.kunde_id; })[0];
          if (!ks) throw Fehler("Der Rechnung fehlt ein Kunde.");
          if (!String(bs.strasse || "").trim() || !String(bs.plz || "").trim() || !String(bs.ort || "").trim()) throw Fehler("Dem Betrieb fehlt die vollständige Anschrift.");
          if (!String(ks.strasse || "").trim() || !String(ks.ort || "").trim()) throw Fehler("Dem Kunden fehlt die vollständige Anschrift.");
          if (!String(rs.leistungszeitraum || "").trim()) throw Fehler("Der Leistungszeitraum fehlt.");
          var js = new Date().getFullYear(), schluessel = "RE-" + js, nummer = (bs.zaehler[schluessel] || 0) + 1;
          bs.zaehler[schluessel] = nummer;
          var nrs = schluessel + "-" + ("000" + nummer).slice(-4);
          var f = new Date((rs.datum || heute()) + "T12:00:00"); f.setDate(f.getDate() + (+(bs.zahlungsziel_tage || 14)));
          Object.assign(rs, { nr: nrs, status: "gestellt", gestellt_at: new Date().toISOString(), faellig: rs.faellig || f.toISOString().slice(0, 10) });
          T("verlauf").push({ id: uuid(), betrieb_id: rs.betrieb_id, bezug_typ: "rechnung", bezug_id: rs.id, text: "Rechnung " + nrs + " gestellt", created_at: new Date().toISOString() });
          speichere(); return { id: rs.id, nr: nrs, faellig: rs.faellig };
        }
        if (fn === "rechnung_stornieren") {           // wie Migration 015, nur im Browser
          var rg = T("rechnungen").filter(function (x) { return x.id === a.p_rechnung; })[0];
          if (!rg) throw Fehler("Rechnung nicht gefunden");
          var mg2 = mitglied(rg.betrieb_id); if (!mg2 || ["gf", "buero"].indexOf(mg2.rolle) < 0) throw Fehler("Für Rechnungen fehlt die Berechtigung");
          if (["gestellt", "teilbezahlt", "bezahlt"].indexOf(rg.status) < 0) throw Fehler("Nur gestellte Rechnungen lassen sich stornieren.");
          if (rg.storno_von) throw Fehler("Eine Stornorechnung lässt sich nicht stornieren.");
          if (T("rechnungen").some(function (x) { return x.storno_von === rg.id; })) throw Fehler("Diese Rechnung ist bereits storniert.");
          var bg = T("betriebe").filter(function (x) { return x.id === rg.betrieb_id; })[0];
          var jg = new Date().getFullYear(), sg = "RE-" + jg, ng = (bg.zaehler[sg] || 0) + 1; bg.zaehler[sg] = ng;
          var nrg = sg + "-" + ("000" + ng).slice(-4);
          var gg = { id: uuid(), created_at: new Date().toISOString(), betrieb_id: rg.betrieb_id, nr: nrg, art: "gutschrift",
            kunde_id: rg.kunde_id, auftrag_id: rg.auftrag_id || null, mwst: rg.mwst, steuerfall: rg.steuerfall || "normal",
            netto: -(+rg.netto), brutto: -(+rg.brutto), datum: heute(), faellig: heute(), status: "gestellt",
            gestellt_at: new Date().toISOString(), leistungszeitraum: rg.leistungszeitraum || null, portal_token: uuid(),
            portal_aktiv: true, storno_von: rg.id, storno_grund: String(a.p_grund || "").slice(0, 500) || null,
            positionen: [{ id: uuid(), typ: "pos", text: "Storno zu Rechnung " + rg.nr, menge: 1, einheit: "pausch.", preis: -(+rg.netto) }] };
          T("rechnungen").push(gg); rg.status = "storniert";
          T("verlauf").push({ id: uuid(), betrieb_id: rg.betrieb_id, bezug_typ: "rechnung", bezug_id: rg.id, text: "Storniert durch Stornorechnung " + nrg, created_at: new Date().toISOString() });
          speichere(); return { id: gg.id, nr: nrg, storno_von: rg.nr };
        }
        if (fn === "rechnung_korrektur_anlegen") {     // wie Migration 015, nur im Browser
          var rk = T("rechnungen").filter(function (x) { return x.id === a.p_rechnung; })[0];
          if (!rk) throw Fehler("Rechnung nicht gefunden");
          var mk = mitglied(rk.betrieb_id); if (!mk || ["gf", "buero"].indexOf(mk.rolle) < 0) throw Fehler("Für Rechnungen fehlt die Berechtigung");
          if (rk.status === "entwurf") throw Fehler("Ein Entwurf wird einfach geändert, dafür braucht es keine Korrekturrechnung.");
          var nk = { id: uuid(), created_at: new Date().toISOString(), betrieb_id: rk.betrieb_id,
            nr: "ENTWURF-" + uuid().slice(0, 10), art: rk.art || "rechnung", kunde_id: rk.kunde_id, auftrag_id: rk.auftrag_id || null,
            mwst: rk.mwst, steuerfall: rk.steuerfall || "normal", netto: rk.netto, brutto: rk.brutto, datum: heute(), faellig: null,
            status: "entwurf", leistungszeitraum: rk.leistungszeitraum || null, portal_token: uuid(), portal_aktiv: true,
            korrektur_von: rk.id, storno_grund: String(a.p_grund || "").slice(0, 500) || null,
            positionen: JSON.parse(JSON.stringify(rk.positionen || [])) };
          T("rechnungen").push(nk);
          T("verlauf").push({ id: uuid(), betrieb_id: rk.betrieb_id, bezug_typ: "rechnung", bezug_id: nk.id, text: "Korrekturentwurf zu Rechnung " + rk.nr, created_at: new Date().toISOString() });
          speichere(); return { id: nk.id, korrektur_von: rk.nr };
        }
        if (fn === "frist_erledigen") {           // wie Migration 016, nur im Browser
          var fz = T("fristen").filter(function (x) { return x.id === a.p_frist; })[0];
          if (!fz) throw Fehler("Frist nicht gefunden");
          if (!mitglied(fz.betrieb_id)) throw Fehler("Kein Zugriff auf diese Frist");
          if (fz.status === "erledigt") throw Fehler("Diese Frist ist bereits erledigt.");
          var dz = a.p_datum || heute();
          fz.status = "erledigt"; fz.erledigt_am = dz;
          if (String(a.p_nachweis || "").trim()) fz.nachweis = String(a.p_nachweis).trim().slice(0, 200);
          T("verlauf").push({ id: uuid(), betrieb_id: fz.betrieb_id, bezug_typ: "frist", bezug_id: fz.id,
            text: "Frist erledigt am " + dz + ": " + fz.titel, created_at: new Date().toISOString() });
          var nz = null;
          if (fz.intervall_monate) {
            var wz = new Date(dz + "T12:00"); wz.setMonth(wz.getMonth() + (+fz.intervall_monate));
            var neuf = Object.assign({}, JSON.parse(JSON.stringify(STANDARD.fristen || {})), {
              id: uuid(), created_at: new Date().toISOString(), betrieb_id: fz.betrieb_id, objekt_id: fz.objekt_id,
              anlage_id: fz.anlage_id || null, titel: fz.titel, grundlage: fz.grundlage || "eigen",
              faellig: wz.toISOString().slice(0, 10), intervall_monate: fz.intervall_monate, status: "offen",
              fachbetrieb: fz.fachbetrieb || null, notiz: fz.notiz || null });
            T("fristen").push(neuf); nz = neuf.id;
          }
          speichere(); return { frist: fz.id, erledigt_am: dz, naechste: nz };
        }
        if (fn === "fristen_faellig") {            // wie Migration 016, nur im Browser
          var tage = a.p_tage == null ? 30 : +a.p_tage, grenze = new Date(); grenze.setDate(grenze.getDate() + tage);
          var grenzeS = grenze.toISOString().slice(0, 10);
          var meine = T("mitglieder").filter(function (x) { return u && x.user_id === u.id && x.aktiv; }).map(function (x) { return x.betrieb_id; });
          return T("fristen").filter(function (x) { return meine.indexOf(x.betrieb_id) > -1 && x.status !== "erledigt" && x.faellig <= grenzeS; })
            .sort(function (x, y) { return x.faellig < y.faellig ? -1 : 1; })
            .map(function (x) {
              var o = T("objekte").filter(function (y) { return y.id === x.objekt_id; })[0] || {};
              return { id: x.id, titel: x.titel, faellig: x.faellig, status: x.status, grundlage: x.grundlage,
                objekt: o.name || null, objekt_id: o.id || null,
                adresse: [o.strasse, [o.plz, o.ort].filter(Boolean).join(" ")].filter(Boolean).join(" "),
                einheiten: o.einheiten || null, fachbetrieb: x.fachbetrieb || null, ueberfaellig: x.faellig < heute() };
            });
        }
        if (fn === "lager_buchen") {               // wie Migration 017, nur im Browser
          var lx = T("lager").filter(function (x) { return x.id === a.p_lager; })[0];
          if (!lx) throw Fehler("Lagerartikel nicht gefunden");
          if (!mitglied(lx.betrieb_id)) throw Fehler("Kein Zugriff auf diesen Lagerartikel");
          if (["zugang", "abgang", "korrektur"].indexOf(a.p_art) < 0) throw Fehler("Unbekannte Bewegungsart");
          var mw = +a.p_menge;
          if (!mw) throw Fehler("Bitte eine Menge angeben");
          if (mw < 0) throw Fehler("Die Menge muss positiv sein – die Art bestimmt die Richtung");
          if (a.p_art === "abgang" && a.p_auftrag) {
            var au0 = T("auftraege").filter(function (x) { return x.id === a.p_auftrag && x.betrieb_id === lx.betrieb_id; })[0];
            if (!au0) throw Fehler("Der Auftrag gehört nicht zu diesem Betrieb");
          }
          var alt = T("lager_bewegungen").filter(function (x) { return x.lager_id === lx.id; })
            .reduce(function (s, x) { return s + (x.art === "abgang" ? -x.menge : +x.menge); }, 0);
          var neu0 = alt + (a.p_art === "abgang" ? -mw : mw);
          if (neu0 < 0) throw Fehler("Der Bestand darf nicht negativ werden (" + String(alt).replace(".", ",") + " " + (lx.einheit || "") + " vorhanden).");
          T("lager_bewegungen").push({ id: uuid(), created_at: new Date().toISOString(), betrieb_id: lx.betrieb_id, lager_id: lx.id,
            art: a.p_art, menge: mw, grund: String(a.p_grund || "").trim() || null,
            auftrag_id: a.p_auftrag || null, beleg: a.p_beleg || null, erstellt_von: ich() && ich().id });
          lx.bestand = neu0; speichere(); return { lager: lx.id, bestand: neu0 };
        }
        if (fn === "anfrage_rueckruf_setzen") {      // wie Migration 024, nur im Browser
          var rt = String(a.p_token || ""), rb = T("betriebe").filter(function (x) { return x.anfrage_token === rt && x.gewerk !== "Hausverwaltung"; })[0];
          if (!rb || rt.length < 24 || a.p_rueckruf !== true) return false;
          var ra = T("anfragen").filter(function (x) { return x.betrieb_id === rb.id && Date.now() - new Date(x.created_at).getTime() < 10 * 60 * 1000; }).sort(function (x, y) { return x.created_at < y.created_at ? 1 : -1; })[0];
          if (!ra) return false;
          ra.rueckruf = true; ra.rueckruf_zeitfenster = String(a.p_zeitfenster || "").trim() || null; speichere(); return true;
        }
        throw Fehler("Unbekannte Funktion " + fn);
      },
      datei: {
        hoch: async function (pfad, file) {
          if (file.size > 3e6) throw Fehler("Im Testmodus höchstens 3 MB je Datei.");
          var url = await new Promise(function (ok, nein) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = nein; r.readAsDataURL(file); });
          data.dateien = data.dateien || {}; data.dateien[pfad] = url; speichere(); return pfad;
        },
        link: async function (pfad) { return (data.dateien || {})[pfad] || ""; }
      },
      mitgliedAendern: async function (b, u, patch) {
        var m = T("mitglieder").filter(function (x) { return x.betrieb_id === b && x.user_id === u; })[0], ich0 = mitglied(b);
        if (!m || !ich0 || ich0.rolle !== "gf") throw Fehler("Nur die Geschäftsführung darf Rollen ändern.");
        Object.assign(m, patch); speichere(); return m;
      },
      testdatenLoeschen: function () { localStorage.removeItem(DB); localStorage.removeItem(SITZUNG); }
    };
    return api;
  }

  function uebersetze(m) {
    var T = {
      "Invalid login credentials": "E-Mail oder Passwort ist falsch.",
      "Email not confirmed": "Die E-Mail-Adresse ist noch nicht bestätigt. Wir haben Ihnen gerade eine neue E-Mail geschickt.",
      "User already registered": "Diese E-Mail ist schon registriert. Bitte melden Sie sich an – oder fordern Sie die Bestätigungs-Mail neu an.",
      "Password should be at least 6 characters.": "Das Passwort muss mindestens 8 Zeichen haben.",
      "Failed to fetch": "Keine Verbindung zum Server. Bitte Internet prüfen.",
      "Email rate limit exceeded": "Es wurden zu viele E-Mails angefordert. Ohne eigenen E-Mail-Anbieter erlaubt Supabase nur 2 pro Stunde. Bitte warten – oder den Testmodus nutzen.",
      "Signups not allowed for this instance": "Neue Konten sind in diesem Projekt abgeschaltet. In Supabase unter Authentication → Sign In / Providers → Email prüfen.",
      "Email address not authorized": "Diese E-Mail-Adresse ist für den Versand nicht zugelassen. In Supabase den E-Mail-Anbieter (SMTP) prüfen.",
      "Token has expired or is invalid": "Der Link ist abgelaufen. Bitte fordern Sie eine neue E-Mail an.",
      "New password should be different from the old password.": "Das neue Passwort muss sich vom alten unterscheiden."
    };
    if (T[m]) return T[m];
    if (/rate limit/i.test(m)) return "Zu viele Versuche in kurzer Zeit. Bitte warten Sie ein paar Minuten.";
    if (/over_email_send_rate_limit|email.*rate limit/i.test(String(m))) return "Es wurden zu viele E-Mails angefordert (Supabase: 2 pro Stunde ohne eigenen Anbieter). Bitte warten – oder den Testmodus nutzen.";
    if (/JWT expired/i.test(m)) return "Bitte melden Sie sich erneut an.";
    if (/violates row-level security|permission denied/i.test(m)) return "Dafür fehlt Ihnen die Berechtigung.";
    if (/duplicate key/i.test(m)) return "Dieser Eintrag existiert schon.";
    return m;
  }

  var aktiv = CFG.supabaseUrl && CFG.supabaseKey ? supabase(CFG.supabaseUrl, CFG.supabaseKey) : lokal();
  window.KDB = aktiv;
})();
