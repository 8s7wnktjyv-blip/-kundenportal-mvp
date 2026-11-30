# Kundario – Gesamtplan (Stufe 1) und Architektur für Stufe 1–4

**Stand:** 29. November 2026 · **Grundlage:** Antworten von Dominik vom 29.11.2026
**Status:** Vorschlag. Nichts wird umgesetzt, veröffentlicht oder kostenpflichtig eingerichtet, bevor Dominik freigibt.

---

## 0. Offene Punkte, die nur Dominik klären kann

| Nr. | Offener Punkt | Warum nur Dominik | Dringlich |
|---|---|---|---|
| **O1** | **Businessplan-PDF fehlt.** Die Preistabelle habe ich, aber nicht Umsatz-, Kosten- und Kundenzahlen. Für „Auswirkung auf den Umsatz“ (Edition Start) brauche ich die Zahlen oder einen Auszug. | Nur er hat den Finanzplan | hoch (für die Start-Rechnung, nicht für Paket 1) |
| **O2** | **AVV:** geklärt am 29.11.2026 (Screenshot Dominik) – das DPA ist automatisch Teil der Nutzungsbedingungen: „so all organizations get its protections automatically. No separate signed DPA is needed.“ | – | **erledigt** (nur Screenshot ablegen, Unterseiten-Verarbeiter prüfen) |
| **O3** | **Datenbank-Stand unbekannt:** Sind die Migrationen 001–007 eingespielt? Test: Konto in `/app/` anlegen. | Nur er kann es auslösen | hoch (blockiert Paket 1) |
| **O4** | **Edition „Kundario Start“:** 39 €, 1 Nutzer, Funktionsgrenzen (Abschnitt 7.2) – Freigabe nötig, bevor Edition, Preis oder Rechner etwas zeigen. | Preis- und Sortimentsentscheidung | hoch |
| **O5** | **Fristen-Inhalte fachlich bestätigen:** Intervall und Rechtsgrundlage je Vorlage (Abschnitt 9) sind Vorschläge mit Quelle. | Rechtliche Verantwortung | mittel (Paket 4) |
| **O6** | **E-Mail-Versand:** Anbieterentscheidung (Abschnitt 10). Bis dahin nur Erinnerungen im Programm. | Kosten + AVV | mittel (Paket 4/5) |
| **O7** | **Repo privat + Cloudflare:** Freigabe für Umzug und Reihenfolge (Abschnitt 12). Danach ist die alte `github.io`-Adresse tot. | Sichtbarkeit, Adresswechsel | mittel |
| **O8** | **Rechtstexte:** Wer prüft (Kanzlei, Abo, IHK)? Vor dem ersten Kunden zwingend (Abschnitt 13). | Vertragspartner | vor Pilot |
| **O9** | **Name/Marke:** „Kundario“ ist Arbeitsname; DPMA/EUIPO vor Domainkauf (Abschnitt 14). | Seine Entscheidung | später |
| **O10** | **Plandokumente im öffentlichen Repo** (Abschnitt 12.4). Soll das bis zum Umzug so bleiben? | Sichtbarkeit | mittel |
| **O11** | **Hausverwaltung:** eigenes Paket oder Pro + zwei Zusatzmodule (Hausverwaltung 129 €, Fristen 129 €)? Deine Antwort lässt beides zu. **Vorschlag:** eigenes Paket „Kundario Hausverwaltung“ (Objekte, Meldungen, Vergabe, Fristen) – sonst zahlt eine kleine Verwaltung 249 + 129 + 129 = 507 €. Preis legst du fest, ich schlage vor: **179–249 €**. | Sortiments- und Preisentscheidung | hoch (Paket 4) |

---

## 1. Kurzfassung

1. **Der Code ist weiter als die Website.** In `app/` steckt ein echtes Gerüst mit Supabase, Anmeldung, Rollen und Zugriffsschutz je Betrieb; Website-Portal, Anmeldung und Kundenbereich sind Attrappen im Browser. Die Website sagt das inzwischen ehrlich.
2. **Das Supabase-Projekt existiert und antwortet** (4.1). Ob die Tabellen eingespielt sind, zeigt erst ein Test durch Dominik.
3. **Kein Geld, kein Umzug, keine Veröffentlichung** ohne Freigabe. Free-Tarif; Upgrade-Grenzen und Kosten in 4.2.
4. **Zwei Editionen, eine Codebasis** (Abschnitt 7): „Kundario Pro“ mit den Businessplan-Preisen (249 € Grundpreis, 99/59/19 € je Rolle, 129 € je Modul, 750 € Einrichtung, 30 Tage Test, 12 Monate) und „Kundario Start“ als Vorschlag (39 €, 1 Nutzer, monatlich kündbar, ohne Einrichtungsgebühr). Der Preisrechner der Website nutzt die Pro-Werte bereits korrekt; Start erscheint dort **erst nach Freigabe**.
5. **Stufe 1 umfasst** Grundlage, Kernablauf, Rechnungen (ZUGFeRD zuerst), Hausverwaltung mit Mieter-Meldung und Fristen, Website-Angleich. Aufwand rund **32–42 Arbeitstage** meiner Arbeit plus Prüfzeit.
6. **Was ich nicht kann:** ausführen. Kein Postgres, kein Browser, kein Projektzugang. „Getestet“ heißt erst „getestet“, wenn CI oder Dominik es ausgeführt hat.

---

## 2. Entscheidungen von Dominik (29.11.2026) und ihre Folgen

| Nr. | Antwort | Folge im Plan |
|---|---|---|
| 1 | Projekt unbekannt | Geprüft: Projekt antwortet (4.1). Datenbank-Stand muss Dominik testen (O3). **Kein neues Projekt.** |
| 2 | Free-Tarif, kein Upgrade ohne Zustimmung | Grenzen und Upgrade-Schwellen in 4.2; 0 €, solange nur Testdaten verarbeitet werden |
| 3 | AVV unbekannt, nicht selbst akzeptieren | **Geklärt:** DPA automatisch in den Nutzungsbedingungen enthalten (4.3). `nurTestdaten` bleibt trotzdem aktiv, bis Sicherungen (Pro) und Rechtstexte stehen |
| 4 | Businessplan-Preise fix; **zwei Editionen** | Abschnitt 7: Pro-Preise fest, Start 39 € als Vorschlag, Feature-Flags, Wechselregeln, Kosten- und Kannibalisierungsrechnung |
| 5 | Alle vier Fristen-Vorlagen + freie Fristen | Abschnitt 9: Rechtsgrundlagen mit Quelle, Werte als anpassbarer Vorschlag |
| 6 | E-Mail im Pilot über E-Mail-Programm; Serverversand später | Abschnitt 10: Anbietervergleich + Empfehlung; bis dahin Erinnerungen im Programm |
| 7 | **ZUGFeRD zuerst**, XRechnung als Export | Abschnitt 8: Reihenfolge gedreht, Validierung mit KoSIT im CI |
| 8 | GitHub Actions ja, Kosten prüfen | Abschnitt 11: 12 $ Freikontingent/Monat ≈ 2.000 Linux-Minuten, öffentliche Repos gratis |
| 9 | Privat + Cloudflare Pages, Seite darf nicht offline gehen | Abschnitt 12: Reihenfolge so, dass die Seite durchgehend erreichbar bleibt; Schritte für Dominik; Secret-Prüfung |
| 10 | Rechtliche Prüfung später, aber vor dem ersten Kunden | Abschnitt 13: Entwürfe mit Markierungen, Prüfwege mit Richtpreisen |
| 11 | Keine Domain, Name zuerst prüfen | Abschnitt 14: DPMA/EUIPO, iPhone-tauglich; URLs zentral konfigurierbar |

**Regel aus Antwort 2 und 3, die in den Code kommt:** Solange kein AVV bestätigt ist, verarbeitet Kundario **nur Testdaten**. Schalter `nurTestdaten: true` in `app/js/config.js`, sichtbarer Hinweis in der App.

---

## 3. Ist-Analyse (geprüft am 28./29.11.2026)

### 3.1 Funktioniert (Code vorhanden, Logik schlüssig)

| Bereich | Beleg |
|---|---|
| Datenmodell Betrieb/Kunde/Anfrage/Angebot/Auftrag/Termin/Bericht/Rechnung/Zahlung | `supabase/migrations/001_kundario_schema.sql` Z. 13–262 |
| **Mandantentrennung per Row-Level-Security** | `001` Z. 314–358, `002`, `004` Z. 145–181 |
| Rollen gf/buero/aussen/monteur | `001` Z. 33–42, 57–75; Test `10_zugriff_test.sql` Z. 27–28 |
| Rechnungen nach dem Stellen unveränderbar | `003` Z. 1–19, erweitert `004` Z. 38–56 |
| Unterschriebene Berichte unveränderbar | `003` Z. 21–31 |
| Nummernkreis `naechste_nr` | `001` Z. 393–403 (Vergabe im Browser – S3) |
| Kundenportal über Token | `001` Z. 406–462, `004` Z. 183–240 |
| Private Dateiablage je Betrieb | `002` |
| Anmeldung, Registrierung, Einladungen, Sitzung | `app/js/app.js` Z. 61–124, `db.js` Z. 90–115 |
| Offline-Cache für Listen | `db.js` Z. 46–72 |
| Regiebericht → Rechnung mit Abschlägen/Zusatz | `geld.js` Z. 201–219 |
| Zahlung, Mahnstufe, Zahlungserinnerung | `geld.js` Z. 284–301 |
| § 13b, § 19, § 35a auf der Rechnung | `ui.js` Z. 42–49 |
| DATEV-Export (EXTF, SKR 03/04, Windows-1252) | `finanzen.js` Z. 210–280 – Selbstauskunft „Testversion“ |
| Eingangsrechnungen lesen (XRechnung, ZUGFeRD) | `belege.js` Z. 16–37 |
| SQL-Tests (Zugriff, Festschreiben, Ausbau, Einkauf, Belege, Kasse) | `supabase/tests/*.sql` – **von mir nicht ausgeführt** |

### 3.2 Nur Demo (sieht echt aus)

| Was | Beleg |
|---|---|
| Anmeldung auf der Website (Code im Browser erzeugt und angezeigt) | `js/anmelden.js` Z. 28–34; Hinweis `anmelden.html` Z. 65 |
| Auftragsportal der Website (localStorage) | `js/portal.js` Z. 10–12 |
| Endkundenbereich `kunde.html` | Demo im Browser |
| Cockpit-Demo, Branchen-Demos, Prototypenseite | `js/demo*.js`, `js/listen.js` |
| E-Mail-Versand | `supabase/functions/email-senden`, `emailVersand: false` |
| KI-Assistent | `kiAssistent: false`, **nicht Teil dieses Auftrags** |

### 3.3 Fehlt ganz (Stufe 1)

1. **Hausverwaltung:** keine Tabellen `objekte`, `einheiten`, `meldungen`, `vergaben`; keine Mieter-Meldung ohne Konto, kein Foto-Upload, keine Statusseite.
2. **Fristen-Service:** keine Tabelle `fristen`, keine Erinnerungen, keine Nachweis-Ablage.
3. **Mandantenübergreifende Vergabe** (Hausverwaltung → Handwerker).
4. **ZUGFeRD-Ausgang** und **Validierung**; heute selbst gebautes XRechnung-XML (`ausbau.js` Z. 311–342), laut Hilfe nicht mit KoSIT geprüft (`hilfe.js` Z. 130).
5. **Lückenloser Nummernkreis auf der Datenbank** (`geld.js` Z. 266–269).
6. **Storno-/Korrektur-Verknüpfung** (`storno_von` fehlt).
7. **Editionen und Feature-Flags** – heute sind alle Funktionen für jeden sichtbar; Navigation/Rechte fest im Code (`app.js` Z. 8–39).
8. **Schnittstellen-Schicht** für „eigene Lösung + optionale Anbindung“.
9. **Vollständiger Export** je Bereich (heute JSON-Gesamtexport, `mehr.js` Z. 266–270).
10. **`.gitignore`** – inzwischen vorhanden.

### 3.4 Widersprüche Website ↔ Code

| Ort | Aussage | Stand |
|---|---|---|
| `preise.html`, `betriebe.html` | „ISO-27001“, „30 Tage Sicherung“, „zweiter Faktor“ | **korrigiert 28.11.2026** (Server in EU; Sicherungsdauer im AVV; TLS) |
| Website allgemein | „statisch, keine Datenbank, kein Login“ | für die **Website** richtig, für `app/` falsch → Paket 5 trennt klar |
| `anmelden.html` | Code per E-Mail | Seite sagt selbst „Beispielversion“ ✓ |
| `preise.html` | „Pilotphase Jan–März 2027 kostenlos“ | Businessplan: **30 Tage kostenlos testen** → Paket 5 |
| Preisrechner | 249/99/59/19, 2 Monteure frei, Module 129, Einrichtung 750, 12 Monate | **stimmt** (`js/preisrechner.js`); „Selbsteinrichtung kostenlos“ und „30 Tage Test“ fehlen |

### 3.5 Sicherheit und Datenschutz (S1–S15)

| Nr. | Problem | Risiko | Vorschlag |
|---|---|---|---|
| S1 | Datenschutzerklärung beschreibt das Programm nicht | Art. 13 DSGVO | Paket 5, fachlich prüfen |
| S2 | ISO-Behauptung | UWG | **erledigt 28.11.2026** |
| S3 | Rechnungsnummer im Browser; jeder Mitarbeiter kann `naechste_nr` rufen | GoBD (Lücken) | `rechnung_stellen(id)` in der DB, atomar |
| S4 | Kein `storno_von` | Nachweis fehlt | Spalte + Trigger |
| S5 | Sitzung in `localStorage`, keine CSP (GitHub Pages) | XSS | Cloudflare Pages mit `_headers` |
| S6 | Kein `.gitignore` | Geheimnisse im Repo | **erledigt** |
| S7 | Edge Functions `Access-Control-Allow-Origin: *` | fremde Origins | auf eigene Domains begrenzen |
| S8 | Tagesgrenzen im Prozessspeicher | ungenau | in der DB zählen |
| S9 | Upload ohne Typprüfung | schädliche Dateien | PDF/JPEG/PNG/WebP prüfen |
| S10 | Mieter-Meldung (neu) | Spam, Datenabfluss | Honeypot, Zeitfenster, Rate-Limit, Größenlimit, Datenschutzhinweis |
| S11 | `verlauf.user_id` vom Client setzbar | falsche Zuordnung | Trigger setzt `auth.uid()` |
| S12 | Zahlungen ohne Obergrenze | falsche offene Posten | Prüfung in DB-Funktion |
| S13 | Free pausiert nach 1 Woche Inaktivität | Pilot „liegt still“ | vor Pilot Pro (nur mit Freigabe) |
| S14 | Kein sichtbarer Brute-Force-Schutz | Passwort-Raten | Fehlversuche zählen, Turnstile optional |
| S15 | Anmelde-Attrappe auf der Website | Vertrauensverlust | klar als Demo kennzeichnen |

**Gut gelöst:** Mandantentrennung in der Datenbank, Unveränderbarkeit, Token-Portal, private Dateien, deutsche Fehlermeldungen (`db.js` Z. 345–359).

---

## 4. Supabase: Projekt, Free-Tarif, AVV

### 4.1 Was ich geprüft habe (29.11.2026)

Aufruf `https://yalcxqfsihyxftuiajwy.supabase.co/auth/v1/health` → **HTTP 401 `{"message":"No API key found in request"}`**.
Das heißt: **Projekt existiert, Domain und Auth-Dienst antworten.** Es heißt **nicht**, dass die Tabellen eingespielt sind, welcher Tarif läuft oder welche Region. Dafür braucht es den Blick ins Dashboard (O3). **Kein neues Projekt angelegt.**

### 4.2 Grenzen des Free-Tarifs (Quellen: unten)

| Grenze | Free | Bedeutung für echte Kunden |
|---|---|---|
| Pausieren | **nach 1 Woche Inaktivität** | Betrieb, der eine Woche nicht arbeitet, findet ein schlafendes Projekt vor. **Für Pilotbetriebe nicht akzeptabel.** |
| Datenbank | **500 MB** | Texte klein, reicht für 1–3 Betriebe, nicht für 20 |
| Dateien | **1 GB** | ≈ 1.000 Fotos à 1 MB – für einen fotolastigen Betrieb knapp |
| Sicherungen | **keine automatischen** | Kein Wiederherstellungspunkt – Ausschluss für echte Kundendaten |
| E-Mail (Auth) | **2 E-Mails pro Stunde** | Registrierung, Einladung, Passwort-Reset: mehr als zwei Vorgänge pro Stunde gehen nicht |
| Traffic / Nutzer | 5 GB / 50.000 MAU | unproblematisch im Pilot |
| ISO 27001 / SOC 2 | **erst im Team-Tarif** | daher seit 28.11.2026 nicht mehr behauptet |

**Upgrade-Schwellen und Kosten (nur mit Zustimmung):**

| Auslöser | Tarif | Preis (Quelle) |
|---|---|---|
| **Sobald echte Kundendaten verarbeitet werden** (Sicherung + kein Pausieren) | **Pro** | **25 $/Monat** (7 Tage tägliche Sicherungen, 8 GB DB, 100 GB Dateien) |
| DB > 500 MB oder Dateien > 1 GB | Pro | dito |
| mehr als ~2 Auth-Mails/Stunde | eigenes SMTP im Pro-Tarif | SMTP-Anbieter (Abschnitt 10) |
| ISO-27001-Nachweis nötig | Team | 599 $/Monat |
| mehr Rechenleistung | Compute-Zusatz | ab 10 $/Monat (Micro) |

**Empfehlung (Vorschlag, nicht umgesetzt):** Free für Entwicklung und Tests; **vor dem ersten echten Pilotbetrieb Pro für 25 $/Monat** (rund 23 €) – ohne Sicherung keine Kundendaten.

### 4.3 AVV (Data Processing Addendum) – geklärt am 29.11.2026

**Es ist nichts zu unterschreiben.** In „Organization → Legal Documents“ steht wörtlich:

> „Our Data Processing Addendum is incorporated into our Terms of Service, so all organizations get its protections automatically. No separate signed DPA is needed.“

Damit gilt der AVV automatisch mit der Nutzung; Dominik hat den Screenshot der Seite als Nachweis. Zusätzlich steht dort der Verweis auf eine **Transfer Impact Assessment (TIA)** im Trust Center.

**Was trotzdem zu tun ist:**
1. Screenshot von „Legal Documents“ und der DPA-Seite in der eigenen Dokumentation ablegen (Beweis, dass der Stand am 29.11.2026 galt).
2. **Subprocessor-Liste** ansehen (`supabase.com/legal/customer-resources/subprocessor-list`) – sie gehört als Anlage in den eigenen AV-Vertrag mit dem Kunden.
3. **Im Kundenvertrag** (Muster `av-vertrag.html`) den Unterauftragsverarbeiter eintragen: Supabase Pte. Ltd. (Singapur), EU-Standardvertragsklauseln, Datenregion bei der Einrichtung festgelegt.
4. **Vertragliche Lage ≠ technische Sicherheit:** Der AVV erlaubt echte Kundendaten, aber der Free-Tarif hat **keine Sicherungen** und pausiert nach einer Woche. Vor echten Daten also Pro (25 $/Monat) – Entscheidung bei Dominik.

**Einordnung (DPA gelesen 29.11.2026):** Vertragspartner ist die **Supabase Pte. Ltd. (Singapur)**, es gelten die **EU-Standardvertragsklauseln**, Gerichtsstand Irland; Daten werden in der gewählten Region gespeichert und dort verarbeitet (Ziffer 6.1). Muss im Kunden-AV-Vertrag und in der Datenschutzerklärung korrekt benannt werden.

---

## 5. Architektur für alle Stufen

### 5.1 Leitgedanke

Jeder Bereich funktioniert **allein** und hat zusätzlich eine **freiwillige Anbindung**. Eine Schnittstellen-Schicht ragt nie in den Kern.

```mermaid
flowchart TB
  subgraph UI["Eine Oberfläche, responsiv (iPhone 12 und PC)"]
    B["Büro: Angebote, Rechnungen, Planung, Auswertung"]
    M["Montage: Termine, Fotos, Regiebericht, Abnahme"]
    O["Ohne Konto: Mieter-Meldung, Angebot annehmen, Rechnung ansehen"]
  end
  subgraph CORE["Kundario-Kern (Stufe 1)"]
    R["Anmeldung, Rollen, Rechte"]
    D["Postgres + Row-Level-Security (ein Datensatz je Betrieb)"]
    F["Dateien (privat, je Betrieb)"]
    J["Hintergrundjobs: Erinnerungen, Fristen"]
    X["Exporte: CSV, PDF, DATEV, E-Rechnung"]
    P["Editionen und Feature-Flags"]
  end
  subgraph MOD["Fachmodule (andockbar)"]
    M1["Stufe 1 Handwerk: Anfrage bis Rechnung"]
    M2["Stufe 1 Hausverwaltung: Objekte, Meldungen, Vergabe"]
    M3["Stufe 1 Fristen und Nachweise"]
    M4["Stufe 2 Zeit, Plantafel, Lager, Postfach, DMS"]
    M5["Stufe 3 Finanzen, Bankabgleich, KI"]
    M6["Stufe 4 ELSTER, GAEB, Großhändler, Makler"]
  end
  subgraph ADAPTER["Schnittstellen (freiwillig)"]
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
  P --> R
  MOD --> D
  X --> ADAPTER
```

**Feste Regeln des Gerüsts (Paket 1):**
- **Ein Datenmodell:** jede Tabelle trägt `betrieb_id`, jede ist per RLS geschützt; neue Module bringen Tabellen mit, keine neuen Rechte-Muster.
- **Ein Rechte-Modell:** Datenbankfunktion plus Matrix in der App.
- **Eine Modul-Registry** (`K.module`) mit `id, titel, stufe, recht, edition`.
- **Eine Editionen-Konfiguration** (Abschnitt 7.6): eine Codebasis, eine Datenbank, zwei Editionen über Feature-Flags.
- **Eine Schnittstellen-Schicht:** Tabelle `integrationen` + Adapter; Geheimnisse nur in Edge-Function-Secrets.
- **Status-Kennzeichnung:** jeder Bereich trägt `stufe` (1–4); Website und App lesen daraus.

### 5.2 Skizze Datenmodell Stufe 1

```mermaid
erDiagram
  betriebe ||--o{ mitglieder : hat
  betriebe ||--o{ kunden : hat
  betriebe ||--o{ objekte : hat
  objekte ||--o{ einheiten : hat
  objekte ||--o{ meldungen : hat
  meldungen ||--o{ vergaben : geht an
  kunden ||--o{ anfragen : stellt
  anfragen ||--o{ angebote : wird zu
  angebote ||--o{ auftraege : wird zu
  auftraege ||--o{ termine : hat
  auftraege ||--o{ berichte : hat
  berichte ||--o{ rechnungen : wird zu
  rechnungen ||--o{ zahlungen : hat
  objekte ||--o{ fristen : hat
  betriebe ||--o{ integrationen : nutzt
```

### 5.3 Rechte-Konzept

Rollen: `gf`, `buero`, `aussen`, `monteur`, **`hv`**, **`makler`**. **Mieter hat kein Konto** – Token je Objekt/Meldung.

| Bereich | gf | buero | aussen | monteur | hv | makler | Mieter (Token) |
|---|---|---|---|---|---|---|---|
| Betriebsdaten | ändern | lesen | lesen | – | ändern | ändern | – |
| Kunden | alles | alles | eigene | lesen | eigene | eigene | – |
| Angebote | alles | alles | eigene | – | – | eigene | eigenes annehmen/ablehnen |
| Aufträge/Termine | alles | alles | eigene | eigene | – | – | – |
| Berichte/Fotos | alles | alles | eigene | eigene | – | – | – |
| Rechnungen/Zahlungen | alles | alles | – | – | – | – | eigene einsehen |
| Objekte/Einheiten/Fristen | – | – | – | – | alles | lesen | – |
| Meldungen | – | – | – | – | alles | – | eigene melden/einsehen |
| Vergaben | lesen | lesen | – | – | alles | – | – |
| Team/Rollen | alles | – | – | – | alles | alles | – |
| Exporte | alles | alles | eigene | – | eigene | eigene | – |

**Mandantenübergreifend** (`vergaben`, einzige Ausnahme): `betrieb_id` = Hausverwaltung, `hw_betrieb_id`; sichtbar über eine **View** mit Titel, Beschreibung, Fotos, Objektadresse – **keine Mieterkontaktdaten**. Hausverwaltung legt an, Handwerker ändert Status/Preis.

### 5.4 Exports

| Bereich | Format | Stufe |
|---|---|---|
| Kunden, Anfragen, Angebote, Aufträge, Rechnungen, Zahlungen, Objekte, Meldungen, Fristen | CSV (UTF-8/Windows-1252) + PDF-Liste | 1 |
| Rechnungen | PDF (ZUGFeRD), XML (XRechnung), DATEV-Buchungsstapel | 1 |
| Vollbackup je Betrieb | ZIP mit allen Tabellen als CSV + Dateien | 1 |
| Zeit, Material, Lager | CSV | 2 |
| Finanzen | CSV, DATEV | 3 |

---

## 6. Arbeitspakete Stufe 1 (Reihenfolge, Tests, Aufwand)

### Paket 0 – Tests lauffähig machen (Voraussetzung)
- `.github/workflows/tests.yml`: Postgres-Dienst, `supabase/tests/lauf.sh` bei jedem Push.
- **Secret-Prüfung** im CI (gitleaks, Open Source), auch über die Historie.
- `.env.example` mit Platzhaltern (keine Werte).
- **Test:** „ALLE PRÜFUNGEN BESTANDEN“. **Aufwand:** 1–2 Tage (Kontingent: Abschnitt 11).

### Paket 1 – Grundlage
- Migration `008`: `betriebe.art`, **`betriebe.edition` (start/pro)**, **`betriebe.module text[]`**, Rolle `hv`/`makler`, `verlauf`-Trigger für `user_id`, `integrationen` (Gerüst).
- RLS-Härtung: Schreibrechte je Rolle; `naechste_nr` auf gf/buero begrenzen; Zahlungs-Obergrenze.
- Brute-Force-Schutz, deutsche Fehlermeldungen ohne Techniktext.
- **Modul-Registry + Editionen-Konfiguration** (7.6), gesperrte Funktionen lesbar halten (7.3).
- Schalter `nurTestdaten` (kein AVV → nur Testdaten).
- **Tests:** Login, Rollen, Mandantentrennung, neue Rollen, Schreibrechte, Editions-Gates.
- **Aufwand:** 6–7 Tage.

### Paket 2 – Kernablauf Handwerk
- Kundenakte, Angebot, Auftrag, Termin, Fotos/Abnahme am Handy, Regiebericht, Rechnung – Lücken schließen.
- **Start-Edition:** genau dieser Ablauf ohne Montagekräfte-Verwaltung, ohne Plantafel, ohne automatisches Nachfassen.
- **Pro-Edition:** zusätzlich Nachfassen, Kundenportal, Plantafel, Montagekräfte (Rollengrenze + Edition).
- Offline: Fotos und Unterschrift nachreichen.
- **Tests:** Playwright (`tools/e2e_*.js`) + Handtest iPhone.
- **Aufwand:** 6–8 Tage.

### Paket 3 – Rechnungen
- `rechnung_stellen(id)` in der DB (atomar, Nummer + Status + Verlauf), danach `naechste_nr` für Rechnungen sperren (S3).
- `storno_von`/`korrektur_von`, Storno als Gegenrechnung (S4).
- Pflichtangaben § 14 UStG als Prüfliste vor dem Stellen.
- **ZUGFeRD zuerst** (Abschnitt 8), XRechnung als zusätzlicher Export.
- DATEV-Format mit Steuerberater prüfen.
- **Tests:** Nummernlücken, Unveränderbarkeit, Storno, KoSIT-Validator, DATEV-Datei.
- **Aufwand:** 8–11 Tage.

### Paket 4 – Hausverwaltung und Fristen
- Tabellen `objekte`, `einheiten`, `meldungen`, `vergaben`, `fristen` + RLS + Views.
- Mieter-Meldung: Link/QR je Objekt, Foto, Honeypot + Zeitfenster + Rate-Limit, Größenlimit, Datenschutzhinweis vor dem Absenden.
- Freigabe/Weitergabe (Vergabe), Status für alle Beteiligten.
- Fristen: vier Vorlagen + freie Fristen, Erinnerungen, Nachweis-Upload, Erledigt-Status mit Datum (Abschnitt 9).
- **Tests:** Meldung ohne Konto, falscher Token, doppelte Meldung, Vergabe-Sichtbarkeit (kein Mieterkontakt), Frist-Erinnerung, Nachweis.
- **Aufwand:** 8–10 Tage.

### Paket 5 – Website und Demo angleichen
- Website: nur bewerben, was läuft; Stufe je Bereich aus der Modul-Liste.
- Datenschutz um das Programm erweitern (S1), Anmelde-Attrappe kennzeichnen (S15), Pilotphase ↔ 30 Tage Test angleichen, „Selbsteinrichtung kostenlos“ ergänzen.
- Demo und App gleich aussehen.
- **Aufwand:** 4–5 Tage. **Rechtstexte:** Abschnitt 13.

**Summe Stufe 1:** ca. **33–43 Arbeitstage** plus Prüf- und Rechtszeit.

---

## 7. Editionen und Preise

### 7.1 Gültige Preisliste „Kundario Pro“ (fix laut Businessplan, 29.11.2026)

| Position | Preis (netto) |
|---|---|
| Grundpreis inkl. 1 Büro-Nutzer | **249 €/Monat** |
| je weiterer Büro-Nutzer | 99 €/Monat |
| je Außendienst-Nutzer | 59 €/Monat |
| je Montagekraft | 19 €/Monat (die ersten 2 kostenlos) |
| je Zusatzmodul | 129 €/Monat |
| Einrichtung durch Vertriebspartner | 750 € einmalig |
| Selbst einrichten mit Assistent | kostenlos |
| Test | 30 Tage kostenlos |
| Laufzeit | 12 Monate, danach monatlich kündbar |

**Abgleich Website (geprüft 29.11.2026):** `js/preisrechner.js` rechnet mit 249 / 99 / 59 / 19 (2 Monteure frei), Modulen 129 €, Einrichtung 750 €, 12 Monaten – **stimmt**. Es fehlen „Selbsteinrichtung kostenlos“ und „30 Tage Test“ (Paket 5).

### 7.2 Zwei Editionen – eine Software, eine Codebasis, eine Datenbank

| | **Kundario Start** (Vorschlag) | **Kundario Pro** (fix) |
|---|---|---|
| Preis | **39 €/Monat** netto | 249 € Grundpreis + Nutzer + Module |
| Nutzer | 1 | 1 Büro + weitere nach Preisliste |
| Laufzeit | **monatlich kündbar** | 12 Monate, danach monatlich |
| Einrichtung | keine Gebühr, **Selbsteinrichtung mit Assistent** | über Vertriebspartner 750 € (oder selbst, kostenlos) |
| Test | 30 Tage kostenlos | 30 Tage kostenlos |
| Betreuung | keine persönliche Betreuung, Hilfe-Seiten + E-Mail | persönliche Betreuung |
| Zielgruppe | Kleinstbetrieb, Einzelkämpfer | Betrieb mit Büro, Baustelle und Team |

**Funktionsmatrix (Vorgabe von Dominik):**

| Funktion | Start | Pro |
|---|---|---|
| Kunden und Kundenakte | ✓ | ✓ |
| Angebote | ✓ | ✓ |
| Aufträge | ✓ | ✓ |
| Termine (einfacher Kalender) | ✓ | ✓ |
| Fotos und Abnahme am Handy (eigene Person) | ✓ | ✓ |
| Rechnungen als E-Rechnung (ZUGFeRD + XRechnung) | ✓ | ✓ |
| Zahlungserinnerung | ✓ | ✓ |
| DATEV-Export, Datenexport | ✓ | ✓ |
| Automatisches Nachfassen | – | ✓ |
| KI-Vorsortierung der Anfragen | – | ✓ |
| Kundenbereich / Kundenportal | – | ✓ |
| Plantafel / Ressourcenplanung | – | ✓ |
| Montagekräfte (weitere Nutzer, Montage-App) | – | ✓ |
| Automatisierungen | – | ✓ |
| Anbindungen (Lexware, Kalender, Postfach, DATEV-online) | – | ✓ |
| Persönliche Betreuung | – | ✓ |
| Hausverwaltungs-Modul | – | Zusatzmodul **129 €** (oder HV-Paket, O11) |
| Fristen-Service | – | Zusatzmodul **129 €** (oder HV-Paket, O11) |

**Wichtig zur Klarstellung:** „Fotos und Abnahme am Handy“ ist in Start enthalten – der Einzelkämpfer fotografiert und lässt unterschreiben. „Montagekräfte“ meint **weitere Nutzer mit eigener Montage-App**, die es nur in Pro gibt.

### 7.3 Wechsel, Rückwechsel und gesperrte Funktionen

- **Upgrade Start → Pro** jederzeit per Klick, sofort, **ohne Datenverlust**; Preisstellung ab dem nächsten Abrechnungstag.
- **Rückwechsel Pro → Start** möglich (monatlich kündbar in Start): **keine Daten werden gelöscht.**
  - Pro-Funktionen werden **schreibgeschützt**: lesen und exportieren ja, neue Datensätze nein.
  - **Montagekraft-Zugänge werden deaktiviert**, nicht gelöscht (Wiedereinschalten beim Upgrade).
  - **Hausverwaltungs- und Fristen-Daten bleiben vollständig lesbar und exportierbar.**
  - Dauerhaft gesperrt wird nichts – auch nach einem Jahr nicht (Datenhoheit).
- **Technisch:** Lesen immer erlaubt; Schreiben prüft `hat_funktion(betrieb, funktion)` **serverseitig** (Datenbankfunktion). Die Oberfläche blendet zusätzlich aus.
- **Oberfläche:** gesperrte Pro-Funktionen **dezent** mit dem Hinweis **„In Pro enthalten“** (kleine Marke, kein Fenster, kein Sperrbildschirm, keine Wiederholung). Ein Klick führt zur Editionsübersicht, nicht zu einer Verkaufsseite.

### 7.4 Trägt der Preis von 39 €? (Rechnung, Annahmen offen)

Annahmen: Infrastruktur wird ab dem ersten zahlenden Kunden auf Supabase Pro und einem E-Mail-Dienst betrieben; Support durch Dominik; Zahlungsdienst mit ~1,10 € Gebühr je 39-€-Zahlung.

| Kostenart | Monatlich | Bei 10 Start-Kunden je Kunde | Bei 25 je Kunde |
|---|---|---|---|
| Supabase Pro | 25 $ ≈ 23 € | 2,30 € | 0,92 € |
| E-Mail (Brevo Starter) | 7 € | 0,70 € | 0,28 € |
| Domain, Cloudflare | ~1 € | 0,10 € | 0,04 € |
| Zahlungsgebühr (39 €) | – | 1,10 € | 1,10 € |
| **Summe Technik** | | **≈ 4,20 €** | **≈ 2,34 €** |
| Support (15 Min × 40 €/Std.) | – | 10,00 € | 10,00 € |
| **Kosten je Kunde** | | **≈ 14,20 €** | **≈ 12,34 €** |
| **Marge je Kunde** | | **≈ 24,80 € (64 %)** | **≈ 26,66 € (68 %)** |

**Break-even:** Bei 39 € ist der Kunde ab **etwa 40 Minuten Support im Monat** ein Nullsummengeschäft. Deshalb die Regeln für Start:
- **nur Selbsteinrichtung** (Assistent, Hilfe-Seiten, Video), keine Telefonberatung;
- E-Mail-Support mit Antwort innerhalb von zwei Werktagen;
- Obergrenze im Finanzplan prüfen (Vorschlag: **25 Start-Kunden gleichzeitig**), damit der Support nicht den Tag frisst.

**Ehrlich:** Diese Rechnung ist eine Schätzung mit klaren Annahmen. Ohne das Businessplan-PDF (O1) kann ich sie nicht gegen den Finanzplan stellen.

### 7.5 Risiko: Pro-Kunden wechseln zu Start

| Szenario (10 Pro-Kunden) | Umsatzverlust/Monat |
|---|---|
| 1 Kunde wechselt | −210 € (249 → 39) |
| 2 Kunden wechseln | −420 € |
| 3 Kunden wechseln | −630 € |

**Warum das Risiko begrenzt ist:** Wer Monteure führt, braucht Montagekräfte, Plantafel, Kundenportal und Betreuung – alles nur in Pro. Start ist **kein „Pro light“**, sondern ein anderes Werkzeug (Einzelkämpfer).

**Schutzmaßnahmen:**
1. **Keine** Pro-Funktion in Start, die ein wachsender Betrieb braucht (kein Kundenportal, keine Montagekräfte, keine Plantafel).
2. **Kein Rückwechsel-Rabatt**, kein „Downgrade-Angebot“ im Gespräch.
3. **Vor dem Rückwechsel ein Hinweis** in der App: welche Funktionen dann schreibgeschützt sind.
4. **Monatlich messen:** Anteil der Wechsel, Gründe, verlorener Umsatz. Steigt der Anteil über 5 %, wird Start neu zugeschnitten.
5. **Ehrliche Einschätzung:** Das Risiko ist real, aber tragbar, solange Start wirklich nur das Werkzeug für Einzelkämpfer bleibt. Bekommt Start später Kundenportal oder Montagekräfte, wird es zum Pro-Ersatz – dann ist die Edition falsch geschnitten.

### 7.6 Technik: eine zentrale Konfiguration für Editionen und Funktionen

Eine Datei als einzige Quelle für App, Website und Preisrechner:

```js
/* app/js/editionen.js – die einzige Stelle für Preise, Grenzen und Funktionen */
window.EDITIONEN = {
  start: {
    name: "Kundario Start", preis: 39, monatlich: true, einrichtung: 0, test: 30,
    nutzer: { buero: 1, aussen: 0, monteur: 0 },
    funktionen: ["kunden", "angebote", "auftraege", "termine", "fotos", "abnahme",
                 "rechnungen", "e_rechnung", "zahlungserinnerung", "datev", "export"]
  },
  pro: {
    name: "Kundario Pro", preis: 249, monatlich: false, einrichtung: 750, test: 30,
    nutzer: { buero: 1, aussen: 0, monteur: 2 },
    funktionen: ["…alle aus start…", "nachfassen", "ki_vorsortierung", "kundenportal",
                 "plantafel", "montagekraefte", "automatisierungen", "anbindungen", "betreuung"],
    module: { hausverwaltung: 129, fristen: 129 }
  }
};
```

- `betriebe.edition` (`start`/`pro`) und `betriebe.module text[]` in der Datenbank.
- `hat_funktion(betrieb, funktion)` prüft Edition und Module.
- Die Oberfläche liest **dieselbe** Liste (Registry), damit nichts doppelt gepflegt wird.
- **Preise und Grenzen ändern = eine Datei**, kein Umbau. Neue Funktion verschieben = eine Zeile.
- Abgleich mit der Datenbank: eine kleine Prüfung im CI, dass jede Funktion in der Datenbank auch in `editionen.js` vorkommt (und umgekehrt) – sonst driften die Listen auseinander.
- **Start erscheint nicht** auf Website und Preisrechner, bis Dominik freigibt (`sichtbar: false`).

---

## 8. E-Rechnung: ZUGFeRD zuerst

| Schritt | Inhalt | Test |
|---|---|---|
| 1 | Bibliothek statt Eigenbau: **`e-invoice-eu`** (freie Lizenz, JavaScript/TypeScript; XRechnung UBL/CII, Factur-X/ZUGFeRD; auch im Browser). Ersetzt das selbst gebaute UBL (`ausbau.js` Z. 311–342). | Beispielrechnung erzeugen |
| 2 | **ZUGFeRD-PDF** (Profil EN 16931, PDF mit eingebettetem XML) – **serverseitig** in einer Edge Function, weil PDF/A im Browser nicht zuverlässig entsteht (die Bibliothek sagt das selbst) | PDF öffnen, XML auslesen (App kann das: `belege.js` Z. 16–37) |
| 3 | XRechnung (XML) als zusätzlicher Export | Validierung |
| 4 | **Prüfung mit dem KoSIT-Validator** (Apache 2.0, Java, CLI/Daemon, XRechnung-Konfiguration) im CI | Bericht: „0 Fehler, 0 Warnungen“ je Beispiel |
| 5 | Pflichtangaben § 14 UStG als Prüfliste vor dem Stellen (Nummer, Datum, Anschriften, Menge/Art, Entgelt, Steuersatz, Leistungszeitraum, § 13b-/§ 19-Hinweise) | Testrechnung je Steuerfall |

**Risiko:** ZUGFeRD-PDF ist der schwierigste Teil. Wenn PDF/A nicht stabil wird, bleibt XRechnung lieferbar; nach Dominiks Vorgabe wird **zuerst** ZUGFeRD gearbeitet.

---

## 9. Fristen-Service (Vorlagen, Quellen, Vorschläge)

**Grundsatz:** Jede Vorlage trägt eine **Quellenangabe**; das Intervall ist ein **anpassbarer Vorschlag**; die Hausverwaltung bleibt verantwortlich.

| Vorlage | Rechtsgrundlage (Quelle) | Vorschlag Intervall | Hinweis |
|---|---|---|---|
| **Heizungsprüfung / Heizungsoptimierung** | **§ 60b GEG** (gesetze-im-internet.de/geg/__60b.html, gelesen 29.11.2026) | Prüfung 15 Jahre nach Einbau (innerhalb eines Jahres danach); Anlagen vor 1.10.2009: **bis 30.9.2027**; Optimierung innerhalb eines Jahres | wassergeführte Heizung, **keine Wärmepumpe**, Gebäude mit **mindestens 6** Einheiten; Ergebnis **schriftlich** (Abs. 5); Ausnahmen Abs. 7 |
| **Rauchmelder-Prüfung** | **Landesbauordnung** des Bundeslands (z. B. Art. 46 BayBO) | jährliche Sichtprüfung (Empfehlung) | keine bundesweit einheitliche Frist; Bundesland je Objekt hinterlegen |
| **Legionellen-Untersuchung** | **Trinkwasserverordnung (TrinkwV)**, Untersuchungspflicht für Großanlagen | jährlich (Vorschlag) | Anlagen > 400 l Speicher bzw. > 3 l in der Leitung; Ausnahmen und Paragraf fachlich prüfen |
| **Feuerstättenschau** | **Schornsteinfeger-Handwerksgesetz (SchfHwG)** | Intervall des Bezirksschornsteinfegers (Termin wird mitgeteilt) | kein eigenes Intervall; Termin übernehmen, Nachweis ablegen |

**Zusätzlich frei anlegbar:** Name, Intervall (Monate), Objekt/Einheit, Verantwortlicher, Vorlaufzeit der Erinnerung, Notiz.
**Immer:** Nachweis-Upload (PDF/Foto), Erledigt-Status mit Datum, Historie, CSV-Export.

**Ehrlich:** § 60b GEG habe ich im Originaltext geprüft. Die anderen drei Intervalle sind **Vorschläge**, keine geprüften Rechtsaussagen – Bestätigung ist O5.

---

## 10. E-Mail: Vergleich und Empfehlung

**Jetzt (Pilot):** über das E-Mail-Programm des Nutzers (`mailto` mit vorbereitetem Text) – 0 €.
**Bis Serverversand freigegeben ist:** Fristen und Zahlungserinnerungen **im Programm anzeigen** (Liste „Heute fällig“ + Glocke).

| Anbieter | Sitz/EU | Freistufe | Erste bezahlte Stufe | AVV |
|---|---|---|---|---|
| **Brevo** | EU (Frankreich/Deutschland) | Free-Plan vorhanden (Mengen nicht maschinenlesbar bestätigt) | **Starter 7 €/Monat** (jährlich 76 €), 5.000 E-Mails/Monat | laut Anbieter vorhanden – **vor Nutzung prüfen** |
| **Resend** | USA (SCC nötig) | 3.000/Monat, aber **100 pro Tag** | **20 $/Monat** für 50.000 | „GDPR compliance“ angegeben, AVV prüfen |
| **Supabase (eingebaut)** | EU-Region möglich | **2 E-Mails pro Stunde** | erst mit eigenem SMTP | über Supabase-DPA abgedeckt |

Quellen: `brevo.com/pricing.md` (Stand 29.09.2026), `resend.com/pricing`, `supabase.com/docs/guides/auth/rate-limits` (abgerufen 29.11.2026).

**Empfehlung:** **Brevo Starter (7 €/Monat)** für Serverversand – EU-Sitz, deutschsprachiger Vertragspartner, Preis verschwindet gegenüber 249 €. Voraussetzung: eigene Absender-Domain mit SPF/DKIM/DMARC, AVV prüfen. **Nichts wird eingerichtet** (O6).

---

## 11. GitHub Actions: Kontingent und Kosten

Quelle: `docs.github.com/en/billing/concepts/product-billing/github-actions` (29.11.2026).

| Punkt | Wert |
|---|---|
| Freikontingent GitHub Free | **12 $ „included compute usage“ pro Monat** (Dollar-Betrag, kein Minutenpaket) |
| Linux 2-Kern-Runner | 0,006 $/Minute → **≈ 2.000 Minuten/Monat** |
| Öffentliche Repositories | Standard-Runner **kostenlos** |
| Artefakte / Cache | 500 MB / 10 GB |
| Ohne Zahlungsmethode | Nutzung wird nach Verbrauch **blockiert** – keine Rechnung |

**Bedeutung:** Bei ~3 Minuten je Lauf ≈ 650 Läufe/Monat im privaten Repo. **Keine Kosten**, solange das Kontingent reicht; ohne Zahlungsmethode kann nichts berechnet werden.

---

## 12. Repo privat + Cloudflare Pages: Umzug ohne Ausfall

### 12.1 Was mit der jetzigen Adresse passiert

GitHub Pages für **private** Repositories setzt einen bezahlten GitHub-Tarif voraus. Wird das Repo privat, ist `8s7wnktjyv-blip.github.io/-kundenportal-mvp/` **sofort tot**. Deshalb diese Reihenfolge:

```mermaid
flowchart LR
  A["Heute: GitHub Pages<br/>öffentlich, live"] --> B["1. Cloudflare Pages verbinden<br/>(Repo noch öffentlich)"]
  B --> C["2. Neue Adresse prüfen<br/>(alle Seiten, /intern/ gesperrt)"]
  C --> D["3. Erst dann Repo privat"]
  D --> E["Neue Adresse bekanntgeben<br/>QR-Codes, Flyer, Links"]
```

### 12.2 Schritte für Dominik

| Schritt | Wo | iPhone? | Dauer |
|---|---|---|---|
| Cloudflare-Konto anlegen (kostenlos) | `dash.cloudflare.com/sign-up` | ja | 5 Min |
| **Workers & Pages → Create → Pages → Connect to Git**, GitHub verbinden, Repo wählen | Cloudflare | ja (fummelig) | 10 Min |
| Einstellungen: Produktionszweig `app-entwicklung`, Framework „None“, Build-Befehl leer, Ausgabe `/` | Cloudflare | ja | 2 Min |
| Neue Adresse prüfen: Startseite, `/vergleich.html`, `/intern/` (gesperrt), `/app/`, `/docs/` | Browser | ja | 5 Min |
| Erst danach: GitHub → Settings → General → Danger Zone → **Change repository visibility → Private** | GitHub | ja | 2 Min |
| QR-Codes/Flyer neu erzeugen (`python3 tools/unterlagen.py`) | Computer | nein | 10 Min |

**Cloudflare-Free-Grenzen** (`developers.cloudflare.com/pages/platform/limits`, 29.11.2026): 500 Builds/Monat, 1 gleichzeitiger Build, 100 Projekte, 20.000 Dateien, 25 MiB je Datei, 100 Header-Regeln, private Repositories werden unterstützt.

### 12.3 Secret-Prüfung

**Geprüft (Arbeitsstand, 29.11.2026):** Suche nach `service_role`, JWT (`eyJhbGciOi…`), `sk-…`, `api_key=`, `password=`. **Gefunden:** nur der **öffentliche** Publishable-Key in `app/js/config.js` und Code, der Passwörter verarbeitet, aber keine enthält. **Keine Geheimnisse im Arbeitsstand.**

**Nicht möglich:** die gesamte Git-Historie durchsuchen (kein Terminal-Zugriff hier). Wege:
1. **Solange das Repo öffentlich ist:** GitHub → Settings → Code security → **Secret scanning** einschalten (für öffentliche Repos kostenlos, prüft auch die Historie).
2. **In Paket 0:** `gitleaks` im CI über die Historie.
3. **Bei Fund:** melden, Schlüssel erneuern (Supabase-Dashboard, SMTP).

### 12.4 Plandokumente im öffentlichen Repo

`docs/` und `intern/` liegen im Repo und sind damit lesbar (nicht verlinkt, `noindex`, in `robots.txt` gesperrt). Bei „privat“ verschwindet das automatisch. Bis dahin: **keine Geheimnisse, keine Personendaten** – eingehalten (Projekt-Ref ist öffentlich).

---

## 13. Rechtliche Prüfung (Entwürfe, Markierungen, Prüfwege)

**Regel:** Vor dem ersten echten Kunden (Pilot Januar 2027) geprüft. Bis dahin Entwürfe mit sichtbaren Markierungen `[PRÜFEN: …]`.

Zu prüfen:
1. **Datenschutzerklärung** – Supabase (Pte. Ltd., Singapur, SCC, Region Frankfurt), Anmeldung, Kundendaten, Fotos, Mieter-Meldung ohne Konto, Löschfristen, Rechte, AVV, keine Cookies.
2. **Nutzungsbedingungen** – Verfügbarkeit, Sicherung, Export, Kündigung, Haftung, Preise, Testphase 30 Tage, **Editionen und Wechsel**.
3. **AV-Vertrag für Kunden** (`av-vertrag.html` als Muster) – Unterauftragsverarbeiter mit Namen, Löschung, Weisungen.

**Prüfwege mit Richtpreisen** (alle **vor Beauftragung prüfen**, nicht von mir verifiziert):

| Weg | Was er bringt | Richtpreis |
|---|---|---|
| **IHK** (z. B. IHK Nürnberg für Mittelfranken) | kostenlose Erstauskunft, Rechtsexperten-Sprechstunde | 0 € für Mitglieder, Termin nötig |
| **Rechtstexte-Generator** (e-recht24, Trusted Shops Rechtstexter) | Datenschutz + AGB als Baukasten | Abo, meist zweistellig pro Monat; Preise beim Anbieter |
| **Kanzlei-Paket IT-Recht** | Prüfung der drei Dokumente, AVV | je Umfang **ca. 500–2.000 €**; Angebote einholen |
| **Steuerberater** | DATEV, Aufbewahrung, E-Rechnung | im Mandat oder Pauschale |

**Keine Rechtsberatung durch mich.** Ich bereite vor und markiere.

---

## 14. Name und Domain

**„Kundario“ ist Arbeitsname.** Vor Domainkauf:

| Schritt | Wo | iPhone? |
|---|---|---|
| **DPMAregister** (Marken, kostenlos) | `register.dpma.de` | ja |
| **EUIPO eSearch plus** (kostenlos) | `euipo.europa.eu/eSearch` | ja |
| Freie Domain prüfen (`.de` DENIC, `.com`) | Registrar | ja |
| Anmeldung: DPMA elektronisch, bis 3 Klassen, **Richtwert 300 €**; EUIPO online, 1 Klasse, **Richtwert 850 €** – Gebühren auf den Behörden-Seiten prüfen | Behörden | nein |
| Patentanwalt/Kanzlei für die Anmeldung empfohlen | – | nein |

**Technisch (Paket 1): keine fest eingetragene Adresse im Code.**
- `config.js`: `domain`, `siteUrl`
- `app/js/config.js`: `appUrl`, `portalUrl`
- `sitemap.xml`/`robots.txt`: beim Domainwechsel einmal ersetzen (im README dokumentiert)
Domainwechsel = ein Eintrag, kein Umbau.

---

## 15. Stufe 2–4 (nur Architektur, nichts bauen)

| Stufe | Inhalt | Vorbereitung jetzt | Vor dem Bau Pflicht |
|---|---|---|---|
| 2 | Zeit/Abwesenheit, Plantafel, Material/Lager/Einkauf, Postfach + Kalender, DMS | Modul-Registry, `integrationen`, `dateien` | – |
| 3 | Finanzübersicht, EÜR, Bankabgleich, KI-Vorprüfung | Konten/Buchungen benannt | **GoBD** (BMF), § 14 UStG, § 147 AO, Verfahrensdokumentation, Steuerberater |
| 4 | ELSTER, Gewerke, GAEB, Großhändler, Makler | nur Nennung | ELSTER-Entwicklerdoku (ERiC), Verträge |

**Nichts davon in diesem Auftrag.** Für Stufe 3/4 gilt: Fehler haften beim Kunden; ohne Verfahrensdokumentation und fachliche Prüfung wird nicht gebaut.

---

## 16. Was ich nicht testen kann (und deshalb offen bleibt)

1. **Keine Ausführung:** kein Postgres, kein Browser, kein Projektzugang. „Funktioniert“ = gelesen und geprüft, nicht ausgeführt.
2. **Datenbank-Stand unbekannt** (O3).
3. **ZUGFeRD-PDF/PDF-A** ist der riskanteste Teil (Paket 3).
4. **Recht:** Fristen, Aufbewahrung, Datenschutz – vorbereitet, nicht verantwortet.
5. **Alleinbetrieb:** jede Zusatztechnik erhöht das Betriebsrisiko. Deshalb Supabase + Cloudflare, kein eigener Server in Stufe 1.

---

## 17. Quellen (alle abgerufen 29.11.2026)

| Thema | Quelle |
|---|---|
| Supabase-Preise und Tarifgrenzen | supabase.com/pricing |
| Supabase AVV/DPA (Fassung 1, 1.8.2026) | supabase.com/legal/dpa |
| Supabase Auth-Grenzen (2 E-Mails/Stunde) | supabase.com/docs/guides/auth/rate-limits (aktualisiert 26.10.2026) |
| GitHub Actions Kontingent | docs.github.com/en/billing/concepts/product-billing/github-actions |
| Cloudflare Pages Grenzen (Free) | developers.cloudflare.com/pages/platform/limits |
| Brevo-Preise | brevo.com/pricing.md (Stand 29.09.2026) |
| Resend-Preise | resend.com/pricing |
| Heizungsprüfung | gesetze-im-internet.de/geg/__60b.html (§ 60b GEG/GModG) |
| Supabase-Projekt erreichbar | `…/auth/v1/health` → HTTP 401 „No API key found“ |
| Bibliothek E-Rechnung | github.com/gflohr/e-invoice-eu (README, WTFPL) |
| Validator | github.com/itplr-kosit/validator (Apache 2.0) |

---

## 18. Nächster Schritt

1. **O2 (AVV) und O3 (Datenbank)** klären – sonst kann Paket 1 nicht sicher starten.
2. **O4 und O11** entscheiden (Edition Start 39 €, Hausverwaltung als Paket oder Module).
3. Danach Freigabe für **Paket 0 + 1**; ich melde Testergebnis, offene Punkte, Risiken und was Dominik tun muss.
4. **Nichts** wird veröffentlicht, umgezogen oder kostenpflichtig gebucht, bevor Dominik es freigibt.
