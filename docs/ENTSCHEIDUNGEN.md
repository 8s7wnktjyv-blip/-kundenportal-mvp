# Entscheidungen – Kundario

Hier steht jede wesentliche Entscheidung: **was**, **warum**, **welche Alternativen** und **wer sie freigegeben hat**.
Stand: 28. November 2026 · alle Einträge bis zur Freigabe sind **Vorschläge**.

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-001 | Backend bleibt **Supabase Cloud, Region Frankfurt** | Code nutzt es bereits; Mandantentrennung über Row-Level-Security ist gebaut und mit Tests hinterlegt; Auth und Dateispeicher enthalten; Wartung durch eine Einzelperson machbar | (B) Neon + eigene Anmeldung/API, (C) eigener Server bei Hetzner | **Vorschlag**, Freigabe offen (Frage 3) |
| E-002 | **Free-Tarif** für Entwicklung, **Pro (25 $/Monat)** ab dem ersten Pilotbetrieb | Free pausiert nach 1 Woche Inaktivität und hat keine automatischen Sicherungen – für Pilotkunden ungeeignet | Team (599 $/Monat) erst bei mehreren Kunden | **Vorschlag** (Frage 3) |
| E-003 | **Kein ISO-27001-Satz** auf der Website, solange kein Team-Tarif und kein Nachweis vorliegt | ISO/SOC 2 sind laut Preisseite erst im Team-Tarif enthalten; die Aussage wäre irreführend (UWG) | Aussage auf „Supabase, Region Frankfurt, AVV“ umstellen | **umgesetzt 28.11.2026** (Aussage jetzt „Server in der EU“) |
| E-004 | Die Website beschreibt künftig **nur, was läuft**; jeder Bereich bekommt die Stufe aus der Modul-Liste | Heute sagt die Website „keine Datenbank, kein Login“, der Code nutzt beides – und umgekehrt sind viele Bereiche „Pilot“, obwohl sie im Code existieren | Website unverändert lassen | **Vorschlag** (Paket 5) |
| E-005 | **Rechnungsnummer wird in der Datenbank** vergeben, in einer Funktion `rechnung_stellen(id)`, in derselben Transaktion | Heute vergibt der Browser die Nummer; Abbruch erzeugt Lücken, jeder Mitarbeiter kann Nummern „verbrennen“ (GoBD) | Nummer weiter im Browser (abgelehnt) | **Vorschlag** (Paket 3) |
| E-006 | **Storno- und Korrekturrechnung** mit Spalte `storno_von`/`korrektur_von` | Nachweis des Zusammenhangs fehlt heute; Storno verweist nur im Text auf das Original | Textvermerk beibehalten (abgelehnt) | **Vorschlag** (Paket 3) |
| E-007 | **E-Rechnung mit Bibliothek**: `e-invoice-eu` (freie Lizenz, JS/TS auch im Browser, XRechnung UBL/CII, Factur-X/ZUGFeRD) statt Eigenbau-XML | Selbst gebautes UBL ist nicht gegen die offiziellen Regeln geprüft; Pflegeaufwand und Fehlerrisiko | Eigenbau weiterpflegen; Python-Bibliothek `factur-x`/`drafthorse` mit eigenem Dienst | **Vorschlag** (Paket 3) |
| E-008 | **Validierung im CI mit dem KoSIT-Validator** (Apache 2.0) | Anerkanntes Prüfwerkzeug; heute steht im Hilfetext selbst, dass nicht geprüft wurde | Nur manuelle Prüfung | **Vorschlag** (Paket 3) |
| E-009 | Zuerst **XRechnung (XML)**, **ZUGFeRD-PDF** als eigener Schritt | ZUGFeRD braucht PDF/A; die Bibliothek nennt das selbst als nicht kampferprobt | ZUGFeRD zuerst (höheres Risiko) | **Vorschlag** (Frage 5) |
| E-010 | **Mieter hat kein Konto**; Zugang über Token je Objekt/Meldung | Datensparsamkeit, kein Passwortaufwand, Weniger Angriffsfläche; gleiches Muster wie das bestehende Kundenportal | Konto für Mieter | **Vorschlag** (Paket 4) |
| E-011 | **Vergabe** (Hausverwaltung → Handwerker) über eigene Tabelle + View, nicht über Mitgliedschaft | Mandanten dürfen nie Mitglied beim anderen werden; der Handwerker braucht nur Titel, Beschreibung, Fotos, Objektadresse – **keine** Mieterkontaktdaten | Handwerker als Mitglied des HV-Betriebs | **Vorschlag** (Paket 4) |
| E-012 | **Positionen** bleiben in Stufe 1 JSON im Angebot/Rechnung (eingefrorenes Dokument), eigene Tabelle ab Stufe 2 | Umbau in Stufe 1 wäre Risiko ohne Nutzen; Nachkalkulation je Position braucht erst Stufe 2 | Sofort normalisieren | **Vorschlag** |
| E-013 | **Hintergrundjobs** zuerst über GitHub Actions, später `pg_cron` | GitHub Actions ist kostenlos und heute beherrschbar; ein bezahlter Scheduler ist im Pilot nicht nötig | Supabase `pg_cron`/`pg_net`, externer Scheduler | **Vorschlag** (Frage 6) |
| E-014 | **App hinter Cloudflare Pages** (Website kann auf GitHub Pages bleiben) | Nur dort lassen sich CSP/HSTS als Header setzen; `_headers` liegt bereits im Repo | GitHub Pages (keine Header möglich) | **Vorschlag** (Paket 1) |
| E-015 | **`.gitignore` + `.env.example`** sofort anlegen | Es gibt heute keine `.gitignore`; eine künftige `.env` landete im Repo | – | **Vorschlag, dringend** (Paket 0) |
| E-016 | **Tests laufen im CI** mit Postgres-Dienst und `supabase/tests/lauf.sh` | Ich kann hier nichts ausführen; ohne CI bleibt „getestet“ eine Behauptung | Tests nur von Hand | **Vorschlag** (Paket 0) |
| E-017 | Keine **kostenpflichtigen Dienste** ohne Freigabe; E-Mail erst über das E-Mail-Programm | Auftragsregel; SMTP-Anbieter kostet Geld und braucht AVV | Sofort SMTP-Anbieter | **Vorschlag** |
| E-018 | **Preisvorschlag** Solo 39 € / Betrieb 89 € / Hausverwaltung 129 €, Einrichtung 249–490 € | 249 € Grundpreis ist nicht „deutlich günstiger“ als HERO Select 69 € und OS 119 € | Preis bleibt bei 249 € | **Vorschlag** (Frage 8) |
| E-019 | **Fristservice** mit Vorlagen (Heizungsprüfung, Rauchmelder, Legionellen, Feuerstättenschau) und Quellenangabe; Richtigkeit fachlich prüfen lassen | Ich kann gesetzliche Fristen nicht verantworten (§ 60b GEG u. a.) | Fristen frei eingeben ohne Vorlagen | **Vorschlag** (Frage 7) |

## Offene Freigaben

- Fragen 1–11 aus `docs/PLAN-GESAMT.md`.
- Ohne Freigabe wird **nichts** umgesetzt, kein Dienst gebucht und nichts veröffentlicht.
- Dringend: **E-003** (ISO-Aussage) und **E-004** (Website-Aussagen), weil sie ein akutes rechtliches Risiko darstellen.
