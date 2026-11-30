# Kundario – Plan für Stufe 1 (Grundlage + Kernablauf)

**Stand:** 28. November 2026
**Auftrag:** Kundario vom Demo-Stand zu einem sicheren Programm für den Pilotbetrieb ausbauen, Architektur für alle vier Stufen, Umsetzung Stufe 1.
**Status dieses Dokuments:** Vorschlag. Es wird nichts umgesetzt, bevor Dominik es freigegeben hat.

---

## 0. Kurzfassung (für Dominik)

1. **Das Wichtigste zuerst:** Kundario ist **keine reine Demo**. Im Ordner `app/` steckt bereits ein funktionierendes Gerüst mit echter Datenbank (Supabase), Anmeldung, Rollen und Zugriffsschutz je Betrieb. Was fehlt, ist die **Hausverwaltung** (Objekte, Mieter-Meldungen, Fristen), die **echte E-Rechnung** (heute selbst zusammengebautes XML) und der **lückenlose Nummernkreis auf der Datenbank**.
2. **Die Website sagte etwas anderes als der Code.** Sie behauptete „Rechenzentrum mit ISO-27001-Zertifizierung“; das ist durch den Free-/Pro-Tarif nicht gedeckt. **Am 28.11.2026 richtiggestellt** (jetzt „Server in der EU“, Sicherungsdauer und Zwei-Faktor-Aussage entfernt). Der Satz „keine Datenbank, kein Login“ stimmt für die Website, nicht aber für `app/` – diese Trennung muss in Paket 5 klar werden.
3. **Technik-Empfehlung:** bei Supabase bleiben (Frankfurt), kostenlose Stufe für die Entwicklung, **25 $/Monat** vor dem ersten zahlenden Kunden. Alternative Anbieter sind geprüft und im Bericht verglichen.
4. **Umfang Stufe 1:** rund **20–30 Arbeitstage** Arbeit durch mich zuzüglich Prüfzeit durch Dominik. Paket 1 (Grundlage) ist das Fundament, ohne das die anderen Pakete nicht sicher sind.
5. **Was ich nicht konnte:** Ich habe hier **keine Datenbank, keinen Browser und keinen Zugang zum Supabase-Projekt**. Ich konnte den Code lesen und die Logik prüfen, aber **nichts ausführen**. Die vorhandenen Datenbank-Tests sind geschrieben, aber von mir nicht gelaufen. Deshalb steht unten überall „geprüft“ (gelesen) und „getestet“ (ausgeführt) getrennt.

---

## 1. Wie ich geprüft habe – und was ich nicht prüfen konnte

**Gelesen (vollständig oder gezielt):**
- `README.md`, `supabase/EINRICHTEN.md`
- Datenbank: `supabase/migrations/001`–`007`, `supabase/tests/*` (Zugriffs-, Festschreib-, Ausbau-, Einkauf-, Belege-, Kasse-Test)
- App: `app/index.html`, `app/js/app.js`, `db.js`, `geld.js`, `finanzen.js`, `ausbau.js`, `belege.js`, `hilfe.js`, `mehr.js`, `kern.js`, `buero.js`, `ui.js`, `config.js`
- Kundenzugang: `app/portal.html`, `app/js/portal.js`
- Hintergrundfunktionen: `supabase/functions/email-senden`, `ki-assistent`
- Website: `config.js`, `index.html`, `preise.html`, `datenschutz.html`, `_headers`, `js/main.js`, `js/portal.js`, `js/anmelden.js`
- Git-Stand (`app-entwicklung`)

**Nicht möglich (und deshalb unten ausdrücklich als ungeprüft markiert):**
- Keine Ausführung von Tests: kein Postgres, kein Browser, kein Supabase-Projektzugriff. Die SQL-Tests sind **geschrieben**, aber von mir **nicht gelaufen**.
- Keine Prüfung, ob das Supabase-Projekt `yalcxqfsihyxftuiajwy` existiert, auf welchem Tarif es läuft und ob die Migrationen eingespielt sind. In `app/js/config.js` steht die Adresse und ein öffentlicher Schlüssel („publishable“), das ist zulässig – aber der Zustand des Projekts ist offen (siehe Frage 1).
- Keine Sichtprüfung der Oberfläche auf einem iPhone.

---

## 2. Ist-Analyse

### 2.1 Das funktioniert (Code vorhanden, Logik schlüssig)

| Bereich | Beleg | Einschätzung |
|---|---|---|
| Datenmodell Betrieb/Kunde/Anfrage/Angebot/Auftrag/Termin/Bericht/Rechnung/Zahlung | `001_kundario_schema.sql` Z. 13–235 | vollständig angelegt, mit Prüfregeln (z. B. `stunden between 0 and 24`, Statuslisten) |
| **Mandantentrennung per Row-Level-Security** | `001` Z. 314–358 (alle Tabellen), `002` (Dateien), `004` Z. 145–181 | sauber gelöst: jede Zeile trägt `betrieb_id`, Sichtbarkeit über `ist_mitglied()`, nicht über die Oberfläche |
| Rollen (gf, buero, aussen, monteur) | `001` Z. 33–42, Hilfsfunktionen Z. 57–75 | Datenbank erzwingt Finance-Rechte; Monteur sieht keine Rechnungen/Angebote (Test `10_zugriff_test.sql` Z. 27–28) |
| **Rechnungen nach dem Stellen unveränderbar** | `003` Z. 1–19, erweitert in `004` Z. 38–56 | Trigger prüft Nummer, Positionen, Beträge, Steuerfall, Skonto, Datum, Kunde, eingefrorenes Dokument |
| **Unterschriebene Regieberichte unveränderbar** | `003` Z. 21–31 | Trigger vorhanden |
| Fortlaufende Nummern je Betrieb/Art/Jahr | `001` Z. 393–403 (`naechste_nr`) | funktioniert, aber siehe Risiko S3 (Vergabe über den Browser) |
| Kundenportal über geheimen Link (Angebot annehmen, Rechnung ansehen) | `001` Z. 406–462, `004` Z. 183–240 | ohne Anmeldung, Token ≥ 24 Zeichen, Antwort/Ablehnung schreibt Verlauf |
| Private Dateiablage je Betrieb | `002` | Bucket nicht öffentlich, Pfad `<betrieb_id>/…`, 20 MB je Datei |
| Anmeldung, Registrierung, Passwort vergessen, Einladung von Mitarbeitern | `app/js/app.js` Z. 61–124, `db.js` Z. 90–115 | Passwort-Anmeldung, Einladung per Token + gleiche E-Mail, Sitzung mit automatischer Verlängerung |
| Offline: zuletzt geladene Listen bleiben lesbar | `db.js` Z. 46–72 | Cache im Browser, Schreiben braucht Netz |
| Regiebericht → Rechnung mit Abschlägen und Zusatzleistungen | `geld.js` Z. 201–219 | rechnet Abschläge ab, übernimmt Zusatzleistungen aus Berichten |
| Zahlung, Teilzahlung, Mahnstufe, Zahlungserinnerung | `geld.js` Z. 284–301 | erzeugt Text, öffnet E-Mail-Programm, vermerkt Mahnstufe |
| § 13b, § 19 (Kleinunternehmer), § 35a (Lohnanteil) | `ui.js` Z. 42–49, `mehr.js` Z. 237 | Hinweise erscheinen auf der Rechnung, Prüfung vor dem Stellen |
| DATEV-Export (Rechnungsausgangs- und Eingangsbuch) | `finanzen.js` Z. 210–280 | EXTF-Buchungsstapel, SKR 03/04, Windows-1252, ausdrücklich „Testversion“ |
| Eingangsrechnungen lesen (XRechnung/ZUGFeRD) | `belege.js` Z. 16–37 | liest UBL und CII, auch eingebettetes XML aus PDF |
| Testgerüst für die Datenbank | `supabase/tests/*.sql`, `lauf.sh` | gute Ansätze (Fremdbetrieb, Löschversuch, Portal ohne Anmeldung) – **nicht ausgeführt** |

### 2.2 Nur Demo / Attrappe (sieht echt aus, ist es nicht)

| Was | Beleg | Problem |
|---|---|---|
| Anmeldung auf der Website | `js/anmelden.js` Z. 28–34 | Der 6-stellige Code wird **im Browser erzeugt und angezeigt**; das „Konto“ liegt in `localStorage`. Keine echte Anmeldung. |
| Auftragsportal auf der Website | `js/portal.js` Z. 10–12 | Anfragen liegen nur im Browser (`localStorage`), es wird nichts verschickt. |
| Endkundenbereich `kunde.html` | `js/kunde.js` | Demo im Browser. |
| Demo-Cockpit | `js/demo.js` (5.700 Zeilen), `demo.html` | erfundene Daten, rein im Browser. |
| Prototypenseite „Nur bei Kundario“ | `nur-bei-kundario.html`, `js/listen.js` | bewusst Prototyp mit Beispieldaten, im Browser gespeichert. |
| E-Mail-Versand | `supabase/functions/email-senden`, `app/js/config.js` `emailVersand: false` | Funktion vorhanden, **nicht eingerichtet**, App öffnet stattdessen das E-Mail-Programm. |
| KI-Assistent | `supabase/functions/ki-assistent`, `kiAssistent: false` | nicht aktiv, in diesem Auftrag ausdrücklich nicht dran. |

### 2.3 Fehlt ganz (für Stufe 1)

1. **Hausverwaltung:** keine Tabellen für `objekte`, `einheiten`, `meldungen`, keine Mieter-Meldung per Link/QR, kein Foto-Upload ohne Konto, keine Freigabe/Weitergabe an einen Handwerksbetrieb, keine Statusseite für alle Beteiligten.
2. **Fristen-Service:** keine Tabelle `fristen`, keine Erinnerungen, keine Nachweis-Ablage.
3. **Mandantenübergreifende Zusammenarbeit:** Es gibt kein Konstrukt, mit dem ein Hausverwaltungs-Betrieb einem Handwerksbetrieb einen Auftrag gibt, ohne dass einer beim anderen Mitglied wird. Das ist der Kern von Ziel 1 und braucht einen eigenen Entwurf (Abschnitt 3.4).
4. **E-Rechnung im geforderten Sinn:** Es gibt nur ein selbst gebautes XRechnung-XML (`ausbau.js` Z. 311–342). **Kein ZUGFeRD**, keine PDF/A-Einbettung, **keine Validierung**. Der Hilfetext sagt es selbst (`hilfe.js` Z. 130): nicht mit dem offiziellen KoSIT-Validator geprüft.
5. **Lückenloser Nummernkreis auf der Datenbank:** Die Nummer wird im Browser angefordert und dann per Update gesetzt (`geld.js` Z. 266–269). Kein Servervorgang, keine Atomarität (Risiko S3).
6. **Storno-/Korrekturrechnung mit Verknüpfung:** Storno erzeugt eine neue Zeile (`geld.js` Z. 303–309), aber es gibt **keine Spalte** `storno_von`/`korrektur_von`. Der Zusammenhang steht nur im Text.
7. **Modul-Gerüst:** keine Registry, an die Stufe 2–4 andocken; Navigation und Rechte sind fest im Code (`app.js` Z. 8–39).
8. **Schnittstellen-Schicht:** Es gibt keine Abstraktion für „eigene Lösung + optionale Anbindung“.
9. **Exporte außer DATEV:** kein vollständiger Datenexport (alle Tabellen), kein PDF-Export je Bereich außer Angebot/Rechnung.
10. **`.gitignore` fehlt** (`list_files` findet keine `.git*`-Datei). Damit landete eine künftige `.env` sofort im Repo. Muss in Paket 1 angelegt werden.

### 2.4 Widersprüche zwischen Website und Code (UWG-Risiko)

| Ort | Behauptung | Tatsächlich |
|---|---|---|
| `index.html` Z. 385, `preise.html`, Auftrag „Ist-Stand“ | „statische Seite, keine Datenbank, kein Login“ | `app/` nutzt eine echte Datenbank mit Anmeldung (`app/js/config.js`, `db.js`). Die **Website** ist statisch, das **Programm** nicht. |
| `preise.html` Z. 286 | „Rechenzentrum in Deutschland mit ISO-27001-Zertifizierung“ | Supabase weist ISO 27001 und SOC 2 **erst im Team-Tarif (599 $/Monat)** aus (Quelle: supabase.com/pricing, abgerufen 28.11.2026). Im Free-/Pro-Tarif ist die Aussage nicht belegt. |
| `README.md` Z. 250 | „keine externen Schriften oder Skripte“ | Der Angebots-Check lädt SheetJS von cdnjs (steht selbst in `datenschutz.html` Z. 95). |
| Fast alle Seiten | „Alle Module: Pilot, Integration erforderlich, geplant“ | Der Kern (Anfragen, Angebote, Aufträge, Berichte, Rechnungen) ist im Code **weiter** als „Pilot“, aber ungetestet im Echtbetrieb. Beides muss ehrlich formuliert werden. |
| `datenschutz.html` | beschreibt nur die Website (Hosting, Formular, Portal) | **Kein Wort** zu Supabase, Anmeldung, Kundendaten, Dateiablage, Auftragsverarbeitung, Löschung im Programm. Das ist die größte Lücke für den Pilotbetrieb. |

### 2.5 Sicherheit und Datenschutz – gefundene Probleme

| Nr. | Problem | Risiko | Beleg | Vorschlag |
|---|---|---|---|---|
| **S1** | Datenschutzerklärung beschreibt das Programm nicht | Rechtsverstoß (Art. 13 DSGVO), Abmahnrisiko | `datenschutz.html` (kein Treffer für „Supabase“, „Server“, „Auftragsverarbeitung“) | Paket 5: Abschnitt „Programm“ mit Supabase (Frankfurt), AVV, Löschfristen, Rechte; von Anwalt prüfen lassen |
| **S2** | ISO-27001-Behauptung nicht durch den Tarif gedeckt | UWG (irreführende Werbung) | `preise.html`, `betriebe.html` | **Erledigt am 28.11.2026:** Aussage ersetzt durch „Server in der EU“; Sicherungsdauer und Zwei-Faktor-Satz entfernt. ISO erst behaupten, wenn Team-Tarif und Nachweis vorliegen |
| **S3** | Rechnungsnummer wird im Browser vergeben und gesetzt; jeder Betriebsangehörige kann `naechste_nr` aufrufen (auch Monteur), Nummern können „verbrannt“ werden; bei Abbruch entsteht eine Lücke | GoBD: Nummernkreis nicht lückenlos nachvollziehbar | `001` Z. 393–403, `geld.js` Z. 266–269, Rechte: `naechste_nr` für alle Mitglieder | Datenbankfunktion `rechnung_stellen(id)`: prüft Status, vergibt Nummer in derselben Transaktion, setzt Status + Verlauf, nur für gf/buero; `naechste_nr` für Rechnungen sperren |
| **S4** | Kein `storno_von`/`korrektur_von` | Nachweis fehlt, Auswertung falsch | `geld.js` Z. 303–309 | Spalte ergänzen, Storno verweist auf Original, Trigger prüft |
| **S5** | Anmelde-Sitzung liegt in `localStorage`; keine CSP, weil GitHub Pages keine Header setzen kann | XSS könnte Token stehlen | `db.js` Z. 11–13, `_headers` nur für Cloudflare | App auf Cloudflare Pages legen (`_headers` liegt schon im Repo) und CSP/HSTS setzen; Website kann bleiben |
| **S6** | Kein `.gitignore` | Geheimnisse landen versehentlich im Repo | `list_files .git*` → nichts | `.gitignore` mit `.env`, `*.local`, `node_modules/` |
| **S7** | Edge Functions mit `Access-Control-Allow-Origin: *` | Aufruf von fremden Seiten möglich (durch Tokenprüfung begrenzt) | `email-senden` Z. 13, `ki-assistent` Z. 7 | Origin auf eigene Domains begrenzen |
| **S8** | Tagesgrenzen der Edge Functions liegen im Prozessspeicher (`Map`) | Nach Neustart zurückgesetzt; bei mehreren Instanzen ungenau | `email-senden` Z. 17, `ki-assistent` Z. 10 | Grenze in der Datenbank zählen (Tabelle `versand_log`) |
| **S9** | Datei-Upload im Testmodus ohne Typprüfung; im Echtbetrieb nur Größe begrenzt | Unerwünschte Dateien (HTML/SVG) im Bucket | `002` (20 MB), App lädt ohne Typfilter | Erlaubte Typen (PDF, JPEG, PNG, WebP) im Upload prüfen, Virenscan später |
| **S10** | Mieter-Meldung (Paket 4) ist noch nicht gebaut – dafür sind Spam-Schutz, Größenlimits und Datenschutzhinweis Pflicht | Missbrauch, Datenabfluss | – | siehe Abschnitt 7, Paket 4 |
| **S11** | `verlauf.user_id` hat Default `auth.uid()`, Client darf Wert setzen | Falsche Zuordnung im Protokoll | `001` Z. 309 | Trigger setzt `user_id = auth.uid()`, Clientwert ignorieren |
| **S12** | Zahlungen ohne Obergrenze (Summe kann Rechnung übersteigen) | falsche offene Posten | `001` Z. 226–235 | Prüfung in `rechnung_stellen`/Zahlungsfunktion: Summe ≤ Brutto (oder Überzahlung ausdrücklich erlauben) |
| **S13** | Supabase Free pausiert nach 1 Woche Inaktivität | Pilotbetrieb „liegt still“ | supabase.com/pricing | Vor Pilottest auf Pro (25 $/Monat) |
| **S14** | Kein Rate-Limit/Brute-Force-Schutz in der App sichtbar | Passwort-Raten | `db.js` Z. 105 | Supabase-eigene Limits + optional Cloudflare Turnstile beim Login; Fehlversuche zählen |
| **S15** | Website-Anmeldung ist Attrappe mit Code im Browser | Nutzer hält es für echt, Vertrauensverlust | `js/anmelden.js` Z. 29–30 | Klar „Demo“ nennen oder auf die echte App verlinken (Paket 5) |

**Was gut gelöst ist:** Mandantentrennung über RLS statt Oberfläche; Rechnungen und unterschriebene Berichte unveränderbar; Portalzugriff nur über langen Zufallstoken; Dateien privat; Rechte auf Datenbankebene für Finanzen; deutsche, verständliche Fehlermeldungen (`db.js` Z. 345–359).

---

## 3. Architektur für alle Stufen

### 3.1 Leitgedanke

Jeder Bereich ist **eigenständig** („eigene Lösung“) und hat zusätzlich eine **freiwillige Anbindung** an vorhandene Programme. Technisch heißt das: eine **Schnittstellen-Schicht**, die nie in den Kern hineinragt. Fällt eine Anbindung aus, funktioniert der Bereich weiter.

### 3.2 Modulkarte

```mermaid
flowchart TB
  subgraph UI["Eine Oberfläche, responsiv (iPhone 12 und PC)"]
    B["Büro-Ansicht<br/>Angebote, Rechnungen, Planung, Auswertung"]
    M["Montage-Ansicht<br/>Termine, Fotos, Regiebericht, Abnahme"]
    O["Ohne Konto<br/>Mieter-Meldung, Angebot annehmen, Rechnung ansehen"]
  end
  subgraph CORE["Kundario-Kern (Stufe 1)"]
    R["Anmeldung, Rollen, Rechte"]
    D["Daten (Postgres + Row-Level-Security, ein Datensatz je Betrieb)"]
    F["Dateien (privat, je Betrieb)"]
    J["Hintergrundjobs<br/>Erinnerungen, E-Mails, Fristen"]
    X["Exporte<br/>CSV, PDF, DATEV, E-Rechnung"]
  end
  subgraph MOD["Fachmodule (andockbar, ohne Umbau)"]
    M1["Stufe 1: Handwerk<br/>Anfrage → Rechnung"]
    M2["Stufe 1: Hausverwaltung<br/>Objekte, Meldungen, Vergabe"]
    M3["Stufe 1: Fristen und Nachweise"]
    M4["Stufe 2: Zeit, Plantafel, Lager, Einkauf, Postfach, DMS"]
    M5["Stufe 3: Finanzen, Bankabgleich, KI"]
    M6["Stufe 4: ELSTER, GAEB, Großhändler, Makler"]
  end
  subgraph ADAPTER["Schnittstellen-Schicht (freiwillig)"]
    A1["Lexware Office / sevDesk"]
    A2["DATEV / Bank"]
    A3["Google / Outlook Kalender"]
    A4["E-Mail-Postfach"]
  end
  B --> R
  M --> R
  O --> D
  R --> D
  D --> F
  J --> D
  D --> X
  MOD --> D
  X --> ADAPTER
```

**Regeln, die das Gerüst tragen (in Paket 1 umzusetzen):**
- **Ein Datenmodell:** jede Tabelle hat `betrieb_id`; jede Tabelle ist per RLS geschützt. Neue Module bringen nur neue Tabellen mit – keine neuen Rechte-Muster.
- **Ein Rechte-Modell:** eine Funktion `darf(bereich, aktion)` in der Datenbank plus eine Matrix in der App. Neue Module ergänzen die Matrix, nicht den Code.
- **Eine Modul-Registry:** `K.module = [{id, titel, stufe, ansicht, recht, aktiv}]`. Navigation und Rechte-Gates entstehen daraus (heute fest in `app.js` Z. 8–39).
- **Eine Schnittstellen-Schnittstelle:** Tabelle `integrationen` (Betrieb, Art, Status, Konfiguration) + ein Adapter je Anbieter. Geheimnisse liegen **nie** in der Datenbank oder im Browser, sondern nur in Edge-Function-Secrets; pro Betrieb maximal ein Verweis.
- **Status-Kennzeichnung:** jeder Bereich trägt `stufe` (1–4). Die Website und die App lesen daraus – dann kann die Website nicht mehr behaupten, was der Code nicht kann.

### 3.3 Datenmodell – Übersicht Stufe 1

```mermaid
erDiagram
  betriebe ||--o{ mitglieder : "hat"
  betriebe ||--o{ kunden : "hat"
  betriebe ||--o{ objekte : "hat"
  objekte ||--o{ einheiten : "hat"
  objekte ||--o{ meldungen : "hat"
  einheiten ||--o{ meldungen : "betrifft"
  meldungen ||--o{ vergaben : "geht an"
  kunden ||--o{ anfragen : "stellt"
  anfragen ||--o{ angebote : "wird zu"
  angebote ||--o{ auftraege : "wird zu"
  auftraege ||--o{ termine : "hat"
  auftraege ||--o{ berichte : "hat"
  berichte ||--o{ rechnungen : "wird zu"
  rechnungen ||--o{ zahlungen : "hat"
  objekte ||--o{ fristen : "hat"
  betriebe ||--o{ integrationen : "nutzt"
```

**Tabellen (neu in Stufe 1 fett):**

| Tabelle | Zweck | Neu/Erweitert |
|---|---|---|
| `betriebe` | Betrieb, Zahlen, Nummernkreis, Steuerangaben | Erweitert: `art` (`handwerk`/`hausverwaltung`/`makler`), `stufe_freigeschaltet` |
| `mitglieder` | Benutzer je Betrieb mit Rolle | Erweitert: Rollen `hv`, `makler` |
| **`objekte`** | Gebäude/Objekt der Hausverwaltung (Adresse, Baujahr, Heizungsart) | Neu |
| **`einheiten`** | Wohnung/Gewerbe im Objekt | Neu |
| **`meldungen`** | Schaden-/Anliegen-Meldung: Titel, Text, Kategorie, Dringlichkeit, Fotos, Melder-Kontakt, Status, Token | Neu |
| **`vergaben`** | Weitergabe einer Meldung von Hausverwaltung an Handwerksbetrieb (zwei Betriebe!) | Neu, Kernstück |
| **`fristen`** | Frist je Objekt (Art, Fälligkeit, Wiederholung, Nachweis) | Neu |
| **`integrationen`** | freiwillige Anbindung (nur Gerüst in Stufe 1) | Neu |
| `kunden`, `anfragen`, `angebote`, `auftraege`, `termine`, `berichte`, `rechnungen`, `zahlungen`, `dokumente`, `verlauf` | Kernablauf Handwerk | bestehend |
| Positionen | heute als JSON in `angebote.positionen` / `rechnungen.positionen` und beim Stellen eingefroren in `rechnungen.dokument` | Eigene Tabelle `positionen` ab **Stufe 2** (Nachkalkulation je Position). Begründung: In Stufe 1 wäre der Umbau Risiko ohne Nutzen; das eingefrorene Dokument bleibt für die GoBD die maßgebliche Fassung. |

**Erweiterungspfad (nur Entwurf, nicht bauen):**
- Stufe 2: `zeiten`, `abwesenheiten`, `plantafel` (besteht in Teilen), `lager`, `artikel` (besteht), `bestellungen`, `postfach_nachrichten`, `dokumente_versionen`.
- Stufe 3: `konten`, `bankumsaetze`, `kategorien`, `ust_vorschau`, `buchungen`.
- Stufe 4: `elstern_uebermittlungen`, `gaeb_dateien`, `grosshaendler_artikel`, `makler_objekte`.

### 3.4 Rollen und Rechte

**Rollen in Stufe 1:** `gf` (Inhaber), `buero`, `aussen`, `monteur`, **`hv`** (Hausverwaltung), **`makler`**.
**Mieter hat kein Konto.** Er meldet per **Link/QR je Objekt** und sieht nur seine eigene Meldung. Das ist Datensparsamkeit und erspart Passwortverwaltung.

| Bereich | gf | buero | aussen | monteur | hv | makler | Mieter (Token) |
|---|---|---|---|---|---|---|---|
| Betriebsdaten | ändern | lesen | lesen | – | ändern | ändern | – |
| Kunden | alles | alles | eigene | lesen | eigene | eigene | – |
| Angebote | alles | alles | eigene | – | – | eigene | eigenes annehmen/ablehnen |
| Aufträge/Termine | alles | alles | eigene | eigene | – | – | – |
| Berichte/Fotos | alles | alles | eigene | eigene | – | – | – |
| Rechnungen/Zahlungen | alles | alles | – | – | – | – | eigene einsehen |
| Objekte/Einheiten | – | – | – | – | alles | lesen | – |
| Meldungen | – | – | – | – | alles | – | eigene melden/einsehen |
| Vergaben (an Handwerker) | lesen | lesen | – | – | alles | – | – |
| Fristen/Nachweise | – | – | – | – | alles | – | – |
| Team/Rollen | alles | – | – | – | alles | alles | – |
| Exporte | alles | alles | eigene | – | eigene | eigene | – |

**Technisch (in Paket 1):**
- `mitglieder.rolle` erweitern (`check`-Regel), `rolle_in()` unverändert.
- RLS je Tabelle mit **einer** Regel:
  `ist_mitglied(betrieb_id)` für eigene Daten,
  Zusatz `darf_finanzen(betrieb_id)` für Geld,
  Zusatz `rolle_in(betrieb_id) = 'hv'` für Objekte/Fristen.
- **Mandantenübergreifend** (`vergaben`) ist die einzige Ausnahme. Regel:
  `betrieb_id` = Hausverwaltung; zusätzlich `hw_betrieb_id`.
  Sichtbar für Mitglieder **beider** Betriebe, aber nur über eine **View** mit den Feldern, die der Handwerker braucht (Titel, Beschreibung, Fotos, Objektadresse – **keine** Mieterkontaktdaten). Schreibrechte: Hausverwaltung legt an, Handwerker ändert nur Status/Preis. Das ist der sicherste Weg, ohne die Mandantentrennung aufzuweichen.
- **Mieter-Token:** `meldungen.token` (≥ 24 Zeichen, `gen_random_bytes`), Zugriff nur über `security definer`-Funktionen `meldung_oeffnen(token)`, `meldung_anlegen(token_objekt, …)`, `meldung_status(token)`. Kein direkter Tabellenzugriff für `anon` (so wie heute beim Kundenportal gelöst, `001` Z. 405–462).

### 3.5 Export-Konzept

| Bereich | Format | Stufe |
|---|---|---|
| Kunden, Anfragen, Angebote, Aufträge, Rechnungen, Zahlungen | CSV (UTF-8 und Windows-1252), je Bereich | 1 |
| Rechnungen | PDF, E-Rechnung (XML), DATEV-Buchungsstapel | 1 |
| Objekte, Meldungen, Fristen | CSV + PDF-Liste | 1 |
| Vollbackup je Betrieb | ZIP mit allen Tabellen als CSV + Dateien | 1 (Anspruch „Daten gehören dem Kunden“) |
| Zeit, Material, Lager | CSV | 2 |
| Finanzen | CSV, DATEV | 3 |

### 3.6 Hintergrundjobs (Erinnerungen, Fristen, E-Mails)

Nötig für: Fristen-Erinnerungen, Zahlungserinnerungen, Nachfassen, tägliche Sicherung.
**Vorschlag:** Zeitplan in der Datenbank (`pg_cron`) ruft eine Edge Function auf, die offene Erinnerungen abarbeitet. **Fallback ohne Kostenrisiko:** geplanter Lauf über GitHub Actions (kostenlos bei öffentlichem Repo) mit Service-Token.
Zu klären: `pg_cron`/`pg_net` sind in Supabase verfügbar, aber die Kombination mit Edge Functions muss im Free-/Pro-Tarif getestet werden (Frage 6).

### 3.7 Oberfläche: PC und Handy

- Eine Codebasis, responsiv, wie heute (`app.css`, Tabellen werden auf dem Handy zu Karten, `app.js` Z. 172–178).
- Büro: breite Tabellen, Tastatur, mehrere Spalten, Druck.
- Baustelle/Mieter: große Ziele, Kamera, Offline-Puffer, Unterschrift auf dem Display.
- Zielgerät: iPhone 12, Safari. Prüfpunkte je Paket: Login, Liste, Formular, Foto, Unterschrift, Download.

---

## 4. Backend-Vergleich (Preise geprüft am 28.11.2026)

| | **A: Supabase Cloud** (heute im Code) | **B: Neon + eigene Anmeldung** | **C: Eigener Server (Hetzner)** |
|---|---|---|---|
| Datenbank | Postgres | Postgres | Postgres (selbst betrieben) |
| Anmeldung | eingebaut (E-Mail/Passwort, Magic Link möglich) | nicht enthalten – selbst bauen oder „Managed Better Auth“ | selbst bauen |
| Dateien | Storage, privat je Betrieb | Object Storage | selbst (MinIO/Verzeichnis) |
| Zugriffsschutz | Row-Level-Security über PostgREST, heute schon umgesetzt | RLS in Postgres, aber **eigene API nötig** | RLS + eigene API |
| Kosten | **Free 0 $** (500 MB Datenbank, 1 GB Dateien, Pause nach 1 Woche Inaktivität) · **Pro 25 $/Monat** (8 GB, tägliche Sicherung 7 Tage, keine Pause) · **Team 599 $/Monat** (u. a. SOC 2 + ISO 27001) | **Free 0 $** (100 Projekte, 1 GB je Projekt, 100 CU-Stunden) · **Launch** nutzungsabhängig, typisch **~15 $/Monat** für eine kleine Datenbank | ab **5,49 €/Monat** (Regular Performance, zzgl. USt.), dazu Arbeitszeit für Betrieb |
| Skalierung | verwaltet, Tarifwechsel | verwaltet, nutzungsabhängig | selbst (eine Person muss es können) |
| Datenschutz / EU | Region Frankfurt wählbar; laut DPA werden Daten in der gewählten Region gespeichert und dort verarbeitet | EU-Regionen; laut Anbieter ISO 27001/27701, SOC 2 | Rechenzentren Falkenstein/Nürnberg/Helsinki, ISO/IEC 27001, C5 |
| AVV (Auftragsverarbeitung) | **ja**, Data Processing Addendum inkl. EU-Standardvertragsklauseln (Fassung 1, 1.8.2026); Vertragspartner Supabase Pte. Ltd. (Singapur), Gerichtsstand Irland | AVV vorhanden (nicht im Detail geprüft) | **ja**, Standard-AGB/AVV von Hetzner |
| Wartbarkeit für eine Person | **hoch** – Sicherungen, Updates, Auth kommen vom Anbieter | mittel – Authentifizierung, Speicher und API selbst | **niedrig** – alles selbst, Ausfall = Stillstand |
| Aufwand Umstellung | **kein** (Code nutzt es bereits) | hoch (Auth, Storage, API, Tests neu) | sehr hoch |
| Risiko | Anbieterabhängigkeit, Preisänderungen | junges Auth-Angebot, mehr Eigenbau | Serverausfall, Sicherheitslücken, Zeit |

**Quellen:** supabase.com/pricing und supabase.com/legal/dpa (abgerufen 28.11.2026), neon.com/pricing (Stand der Seite: 04.11.2026), hetzner.com/cloud (abgerufen 28.11.2026). Preise in USD bzw. EUR zzgl. USt., Änderungen möglich.

**Empfehlung: A (Supabase Cloud, Frankfurt).**
Begründung: Der Code nutzt Supabase bereits, die Mandantentrennung ist über RLS gelöst und getestet (Testskripte vorhanden), Anmeldung und Dateien sind enthalten. Wechsel zu B oder C würde Wochen kosten und die Sicherheit zunächst verschlechtern.
**Wichtig:** Vor dem ersten zahlenden Kunden von Free auf **Pro (25 $/Monat)** wechseln (keine Pause, tägliche Sicherungen). **Nicht** mit ISO 27001 werben, solange der Team-Tarif nicht gebucht ist – oder die Aussage auf „Supabase, Region Frankfurt, AVV“ umstellen.
**Später prüfen:** Wenn Dateien und Sicherungen wachsen, ist der Team-Tarif (599 $) die Stufe mit ISO/SOC 2. Das ist erst bei mehreren zahlenden Kunden sinnvoll.

---

## 5. Arbeitspakete Stufe 1 (Reihenfolge, Tests, Aufwand)

Die Aufwände sind Arbeitstage **meiner** Arbeit; Prüfzeit durch Dominik kommt dazu. Grund: ich kann hier nicht ausführen, also muss jeder Schritt auf einem echten System getestet werden.

### Paket 0 – Tests lauffähig machen (Voraussetzung)
Warum zuerst: Die Regel „Tests schreiben **und ausführen**“ ist heute nicht erfüllbar – es gibt kein Postgres in dieser Umgebung.
- GitHub Actions: Postgres-Dienst, `supabase/tests/lauf.sh` bei jedem Push; Ergebnis im Pull Request.
- `.gitignore` (`.env`, `node_modules/`), `.env.example` mit Platzhaltern.
- **Test:** Der Lauf zeigt „ALLE PRÜFUNGEN BESTANDEN“.
- **Aufwand:** 1 Tag (durch mich) + GitHub-Konto (Dominik, iPhone reicht).
- **Risiko:** `auth.uid()`-Nachbau (`tests/00_supabase_nachbau.sql`) muss vollständig sein; Lücken zeigen sich sofort.

### Paket 1 – Grundlage (Datenbank, Login, Rollen, Modul-Gerüst)
- Migration `008`: `betriebe.art`, Rollen `hv`/`makler`, `verlauf`-Trigger für `user_id`, `positionen`-Entscheidung dokumentiert, `integrationen` (Gerüst).
- RLS-Härtung: Schreibrechte je Rolle präzisieren (heute darf jeder alles außer Löschen), `naechste_nr` auf gf/buero begrenzen.
- Brute-Force-Schutz: Fehlversuche zählen, Sperre nach N Versuchen, optional Cloudflare Turnstile.
- Fehlerbehandlung: alle Meldungen deutsch, keine technischen Texte im UI (heute schon gut, `db.js` Z. 345–359).
- Modul-Registry in `app.js`: Navigation/Rechte aus Daten statt fester Listen.
- Tests: Login, Rollen, Mandantentrennung (bestehend), neue Rollen, Schreibrechte.
- **Aufwand:** 4–5 Tage.

### Paket 2 – Kernablauf Handwerk
- Bestehendes prüfen und Lücken schließen: Kundenakte vollständig, Angebot (Positionen, MwSt, PDF), Auftrag, Termin, Montage-Ansicht, Fotos, Regiebericht, Abnahme, Rechnung.
- Offline: Fotos und Unterschrift nachreichen (vorhandene Ansätze in `db.js` Z. 46–72).
- Tests: Ende-zu-Ende im Browser (Playwright-Skripte liegen vor: `tools/e2e_*.js`) – **auf einem echten Gerät** zusätzlich von Hand.
- **Aufwand:** 5–7 Tage (vieles vorhanden).

### Paket 3 – Rechnungen
- Datenbankfunktion `rechnung_stellen(id)`: Status prüfen, Nummer **in derselben Transaktion** vergeben, `gestellt_at`, eingefrorenes Dokument, Verlauf. Danach ist `naechste_nr` für Rechnungen gesperrt. **(behebt S3)**
- `storno_von`/`korrektur_von` ergänzen, Trigger prüfen. **(behebt S4)**
- Pflichtangaben § 14 UStG als Prüfliste vor dem Stellen (vollständig, inkl. Ausstellungsdatum, fortlaufende Nummer, Steuersatz, Leistungszeitraum, beide Anschriften, § 13b/§ 19-Hinweise).
- **E-Rechnung mit Bibliothek statt Eigenbau:** `e-invoice-eu` (freie Lizenz WTFPL, JavaScript/TypeScript auch im Browser, XRechnung UBL/CII, Factur-X/ZUGFeRD). ZUGFeRD-PDF serverseitig (Edge Function), weil PDF/A im Browser nicht zuverlässig entsteht – die Bibliothek sagt das selbst.
- **Validierung:** KoSIT-Validator (Apache 2.0, Java, CLI) im CI gegen XRechnung-Konfiguration; jede erzeugte Testrechnung muss bestehen.
- DATEV-Export: Format anhand der offiziellen DATEV-Unterlagen prüfen (heute „Testversion“), mit Steuerberater abstimmen.
- Tests: Nummernlücken (Abbruch simuliert), Unveränderbarkeit, Storno, Validator, DATEV-Datei.
- **Aufwand:** 7–10 Tage. **Risiko:** ZUGFeRD-PDF ist der schwierigste Teil; wenn er scheitert, liefern wir zuerst XRechnung (XML) aus und ZUGFeRD in einem eigenen Schritt.

### Paket 4 – Hausverwaltung und Fristen
- Tabellen `objekte`, `einheiten`, `meldungen`, `vergaben`, `fristen` + RLS + Views für die Vergabe.
- Mieter-Meldung: Link/QR je Objekt, Formular mit Foto, Honeypot + Zeitfenster + Mengenbegrenzung als Spam-Schutz, Datenschutzhinweis **vor** dem Absenden, Token nur einmal sichtbar.
- Freigabe durch Hausverwaltung, Weitergabe an Handwerksbetrieb (Vergabe), Status für Mieter, Hausverwaltung und Handwerker.
- Fristen: je Objekt anlegen, Erinnerung X Tage vorher, Nachweis hochladen, Historie.
- Tests: Meldung ohne Konto, falscher Token, doppelte Meldung, Vergabe sieht nur erlaubte Felder (kein Mieterkontakt beim Handwerker), Frist-Erinnerung, Nachweis.
- **Aufwand:** 7–9 Tage. **Rechtlicher Hinweis:** Die gesetzlichen Fristen (z. B. § 60b GEG) hinterlegen wir als **Vorlage mit Quellenangabe**; die Richtigkeit muss Dominik bzw. der Rechtstexte-Dienst bestätigen.

### Paket 5 – Website und Demo angleichen
- Website: nur bewerben, was läuft. Jeder Bereich bekommt „Stufe 1 – verfügbar (Pilot)“ / „geplant (Stufe 2/3/4)“ aus der Modul-Liste.
- ISO-Behauptung entfernen (S2), Datenschutz um das Programm erweitern (S1), Anmelde-Attrappe als Demo kennzeichnen (S15).
- Demo und App gleich aussehen lassen: gleiche Bausteine, Demo nur mit Beispieldaten.
- **Aufwand:** 3–5 Tage. **Ohne mich:** Rechtstexte (Anwalt/Kanzlei) – das ist keine Aufgabe, die ich ersetzen kann.

**Summe Stufe 1:** ca. **27–37 Arbeitstage** zuzüglich Prüf- und Rechtszeit. Realistisch bis April 2027, wenn Dominik die Freigaben zügig gibt und die Pakete nacheinander laufen.

---

## 6. Was Dominik selbst tun muss

| Aufgabe | iPhone? | Computer? | Kosten |
|---|---|---|---|
| GitHub-Konto/Repo-Zugriff bestätigen, Actions einschalten (Paket 0) | ja | – | 0 |
| Supabase-Konto prüfen, Projekt Frankfurt bestätigen, **AVV im Dashboard abschließen** | ja | – | 0 |
| Tarif entscheiden: Free (Test) → Pro (vor Pilotkunden) | ja | – | 25 $/Monat |
| Migrationen im SQL-Editor ausführen (ich liefere die Datei) | ja | – | 0 |
| Anmelde-URLs in Supabase eintragen (Site URL, Redirect) | ja | – | 0 |
| E-Mail-Versand: Anbieter mit EU-Sitz und AVV wählen, SMTP-Daten in Supabase-Secrets | nein (Vertrag) | ja (Formulare) | Anbieter ab ca. 0–10 €/Monat |
| Domain kaufen und verbinden | nein | ja | 5–15 €/Jahr |
| Rechtstexte (Datenschutz, Nutzungsbedingungen, AV-Vertrag) prüfen lassen | nein | ja | Kanzlei/Abo |
| Preise festlegen (Vorschlag unten) | nein | – | – |
| Steuerberater: DATEV-Format und Fristen bestätigen | nein | – | – |
| Test mit einem echten Gerät (iPhone 12) je Paket | ja | – | – |

---

## 7. Preisvorschlag (nur Vorschlag – Dominik entscheidet)

Ausgangspunkt: HERO Select ab 69 €, HERO OS ab 119 €, HERO OS Plus ab 299 €; plancraft ab 44,93 € (Aktion) bzw. 59,90 €; ToolTime 105 € für 5 Mitarbeiter (Aktion). Kundario hat heute 249 € Grundpreis – **das ist nicht „deutlich günstiger“**, sondern teurer als der Einstieg der Wettbewerber.

Vorschlag für ein Modell, das den Einzelgründer-Vorteil ausspielt (alle Preise netto/Monat, Vorschlag zur Diskussion):

| Paket | Inhalt | Vorschlag |
|---|---|---|
| **Solo** | 1 Nutzer, Kunden, Anfragen, Angebote, Aufträge, Rechnungen, E-Rechnung | **39 €** |
| **Betrieb** | bis 3 Büro-Nutzer + 5 Monteure, Hausverwaltungs-Anbindung inklusive | **89 €** |
| **Hausverwaltung** | bis 100 Objekte, Mieter-Meldungen, Fristen, unbegrenzte Handwerker-Kontakte | **129 €** |
| Einrichtung | einmalig, inkl. Übernahme der offenen Vorgänge | **249–490 €** |
| Zusatz Monteur | ab dem 6. | 9 € |

Damit läge Kundario unter HERO OS (119 €) und deutlich unter HERO OS Plus (299 €), bei gleichem oder größerem Funktionsumfang in Stufe 1.

---

## 8. Offene Fragen an Dominik

1. **Supabase-Projekt:** Existiert `yalcxqfsihyxftuiajwy` noch, auf welchem Tarif, und sind die Migrationen eingespielt? (Empfehlung: ich brauche nur „ja/nein“ und den Tarif; Zugangsdaten nie im Chat.)
2. **AVV:** Hast du das Data Processing Addendum im Supabase-Dashboard bestätigt? Ohne das darfst du keine Kundendaten verarbeiten.
3. **Tarif:** Free für die Entwicklung, Pro ab dem ersten Pilotbetrieb – einverstanden? (25 $/Monat, kostenpflichtig.)
4. **E-Mail-Versand:** Soll ich Paket 3 so bauen, dass Rechnungen weiterhin über das E-Mail-Programm gehen, oder soll der Versand gleich über einen Anbieter laufen? (Empfehlung: erst E-Mail-Programm, Anbieter später.)
5. **ZUGFeRD vs. XRechnung:** Reicht für den Pilot zuerst XRechnung (XML) und ZUGFeRD folgt, falls die PDF/A-Erzeugung mehr Zeit braucht? (Empfehlung: ja, in dieser Reihenfolge.)
6. **Hintergrundjobs:** Darf ich für Erinnerungen zuerst GitHub Actions (kostenlos) nutzen, statt einen bezahlten Scheduler? (Empfehlung: ja.)
7. **Fristen:** Welche Fristen soll der Service in Stufe 1 kennen (Heizungsprüfung, Rauchmelder, Legionellen, Feuerstättenschau)? Die gesetzlichen Grundlagen müssen wir belegen; ich schlage vor: Vorlagen mit Quellenangabe, Prüfung durch dich/den Rechtstexte-Dienst.
8. **Preise:** Ist der Vorschlag oben in Ordnung, oder sollen wir bei 249 € bleiben? (Ohne Entscheidung kann die Website nicht ehrlich sein.)
9. **Website:** Soll ich die ISO-Aussage und „keine Datenbank“-Sätze **sofort** korrigieren (kleiner Commit), auch bevor Stufe 1 fertig ist? (Empfehlung: ja – das ist das akuteste Rechtsrisiko.)
10. **Repo-Zustand:** Es liegen uncommittete Dateien aus früheren Schritten im Arbeitsverzeichnis (`vergleich.html`, `nur-bei-kundario.html`, `css/vergleich.css`, `css/nur.css`, `js/listen.js`, Änderungen an `index.html`, `preise.html`, `css/start.css`, `css/style.css`, `js/main.js`, `robots.txt`, `sitemap.xml`). Soll ich sie committen, verwerfen oder liegen lassen?
11. **Branch:** Gearbeitet wird auf `app-entwicklung`. Soll Stufe 1 dort laufen oder auf einem eigenen Branch?

---

## 9. Stufe 2–4: nur Architektur, nichts bauen

- **Stufe 2:** Zeit/Abwesenheit, Plantafel, Material/Lager/Einkauf, Postfach und Kalender (eigene Lösung + Google/Outlook), Dokumentenablage mit Versionen. Architektur trägt das bereits (Modul-Registry, `dateien`, `integrationen`).
- **Stufe 3:** eigene Finanzübersicht, Einnahmen-Überschuss-Rechnung, Bankabgleich, KI-Vorprüfung. **Vor dem Bau Pflicht:** Anforderungen nach GoBD (BMF-Schreiben), § 14 UStG, § 147 AO (Aufbewahrung), Verfahrensdokumentation, Prüfung durch Steuerberater. Nichts davon in Stufe 1.
- **Stufe 4:** ELSTER (ERiC-Schnittstelle, Entwicklerdokumentation), GAEB, Großhändler-Direktbestellung, Makler-Module. Jede davon braucht einen eigenen Vertrag/API-Zugang.
- **Grundsatz:** Diese Stufen werden im Datenmodell und in der Modul-Registry vorbereitet (Tabellen mit `stufe`), aber **nicht** implementiert.

---

## 10. Risiken und was ich hier nicht leisten kann

1. **Keine Ausführung.** Ich kann in dieser Umgebung weder Postgres starten noch einen Browser öffnen. Jede Aussage „funktioniert“ heißt: Code gelesen, Logik geprüft. Getestet wird erst mit Paket 0 (CI) und von Hand durch Dominik.
2. **Supabase-Zustand unbekannt.** Ob die Migrationen im Projekt liegen, weiß ich nicht.
3. **ZUGFeRD-PDF** ist der riskanteste Teil in Paket 3 (PDF/A). Deshalb zuerst XRechnung, ZUGFeRD als eigener Schritt.
4. **Recht.** Fristen (§ 60b GEG), Aufbewahrung (AO) und Datenschutz kann ich technisch vorbereiten, aber nicht rechtlich verantworten. Diese Punkte müssen fachlich geprüft werden.
5. **Alleinbetrieb.** Jede zusätzliche Technik erhöht das Betriebsrisiko. Deshalb bleibt es bei Supabase + statischer Website; keine eigenen Server in Stufe 1.
6. **Website-Behauptungen** sind derzeit teilweise falsch. Das ist ein akutes Risiko, unabhängig vom Code.

---

## 11. Nächster Schritt

1. Dominik beantwortet die Fragen 1–11 (kurz reicht; 9 und 10 sind die dringendsten).
2. Nach Freigabe: **Paket 0** (CI + `.gitignore`) und **Paket 1** (Datenbank, Rollen, Login) – danach Bericht mit Testergebnis.
3. Danach Paket 2, 3, 4, 5 in dieser Reihenfolge, jeweils mit Bericht und Zwischenprüfung.
