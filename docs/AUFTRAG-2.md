# Kundario – Auftrag 2

Stand: 1. Dezember 2026. Diese Liste wird von oben nach unten abgearbeitet. Nach jedem
Punkt: Test, Commit, Push. Rote CI hat Vorrang; ist die CI grün, wird auf Live
übertragen (`AGENTS.md`, Abschnitt 0). Nicht anhalten, bis alle Punkte erledigt sind.

## Qualitätsregeln (gelten für jeden Punkt)

- Pro Bildschirm genau EIN Hauptknopf, alles andere unter „Mehr …“
- Kunde/Objekt und Titel groß, Nummern klein
- Keine leeren Kennzahlen bei neuen Nutzern
- Tippflächen mindestens 44 px, gut lesbarer Kontrast
- Jede geänderte Seite als Screenshot 390 × 844 im Bericht
- Erledigte Punkte hier mit [x] abhaken

## A. Hausverwaltung (Alleinstellungsmerkmal – zuerst)

- [x] A1. „Jetzt kümmern“ auf der Übersicht: je Frist ein Hauptknopf passend zum Status
  (offen → „Fachbetrieb anfragen“, beauftragt → „Erledigt melden“). „Beauftragt“,
  „Erledigt“, ✎ unter „Mehr …“. Objekt und Frist groß, keine Tabelle mit
  „Objekt:“/„Frist:“-Beschriftungen.
- [x] A2. Mieter-Meldungen, leerer Zustand: erklären, wie Mieter melden (QR am Objekt),
  mit Hauptknopf „QR-Aushang für ein Objekt drucken“.
- [x] A3. Objekt-Detail am Handy: oben Adresse + nächste Frist + ein Hauptknopf; darunter
  Anlagen, Fristen, Meldungen, Dokumente als einklappbare Abschnitte.
- [x] A4. QR-Aushang als druckfertiges A4-PDF (großer QR, kurzer Text „Schaden melden –
  ohne App, ohne Anmeldung“, Objektadresse).
- [x] A5. Mieter-Meldung → mit einem Tipp „An Fachbetrieb weitergeben“ (E-Mail-Text oder
  Link vorbereiten, keine kostenpflichtige Mail).
- [ ] A6. Fristenliste-PDF für Eigentümerversammlung: je Objekt, sortiert nach
  Fälligkeit, mit Status und Nachweisen.

## B. Rollen und Handy-Alltag

- [ ] B1. Montagekraft-Sicht durchtesten (echter Einladungsablauf, nicht Rolle
  umschreiben): Startseite zeigt nur „Meine Termine heute“, „Zeit starten/stoppen“,
  „Bericht schreiben“. Kein Umsatz, keine Preise, kein „Neuer Auftrag“.
- [ ] B2. Montagekraft: Auftrag öffnen → Adresse (Karte/Navigation per Tipp),
  Ansprechpartner (Anruf per Tipp), Aufgaben, Fotos hochladen.
- [ ] B3. Zeiterfassung: großer Start/Stopp-Knopf auf der Startseite der Montagekraft;
  Pause; am Tagesende Zusammenfassung.
- [ ] B4. Offline: Auftrag, Bericht und Fotos ohne Netz erfassbar, Abgleich bei Netz,
  sichtbarer Hinweis „offline – wird später gesendet“.

## C. Angebot und Rechnung schneller als die Konkurrenz

- [ ] C1. Anfrage → Angebot senden in höchstens 6 Taps nachweisen (Test zählt Taps).
  Wenn mehr: Schritte zusammenlegen.
- [ ] C2. Angebot aus Katalog: Suche mit Tippfehler-Toleranz, zuletzt genutzte
  Positionen oben.
- [ ] C3. Angebotsvorlagen je Gewerk (3 pro Startpaket), mit einem Tipp übernehmen.
- [ ] C4. Abschlags- und Schlussrechnung aus dem Auftrag mit einem Tipp, bereits
  gestellte Abschläge automatisch abgezogen.
- [ ] C5. Zahlungserinnerung: Vorschlag in „Heute entscheiden“, wenn Rechnung 7 Tage
  überfällig; Text fertig, ein Tipp zum Senden per Link/E-Mail-Programm.
- [ ] C6. Belegerfassung per Foto mit Texterkennung im Browser (kostenlose Bibliothek,
  z. B. tesseract.js, läuft lokal): Betrag, Datum, Lieferant vorschlagen, Nutzer bestätigt.

## D. Website auf App-Stand bringen

- [ ] D1. Website: Punkte, die jetzt live sind (Bautagesbericht, Mängel, Teams,
  Fahrzeiten, GAEB-Export, Mieter-QR, Baustellen-Chat, Datenübernahme, ZUGFeRD,
  GiroCode, Bankabgleich per Upload), von „geplant/Pilot“ auf „verfügbar“ stellen.
  Nur was wirklich live ist.
- [ ] D2. Startseite: Kernbotschaft „Ein Programm für Handwerk und Büro – alle
  Funktionen inklusive“ und „Ihre Bankdaten bleiben bei Ihnen“ (Bankabgleich per Upload).
- [ ] D3. Seite „Umzug in einem Tag“: Schritt-für-Schritt Import aus HERO, plancraft,
  Lexware mit Screenshots aus dem Testmodus.

## E. Aufräumen

- [ ] E1. Offene Entscheidungen E-082, E-083, E-084 in `docs/ENTSCHEIDUNGEN.md`: je
  einen Vorschlag mit Begründung eintragen (Status „Vorschlag“), sinnvolle
  Voreinstellung bauen, die Dominik später ändern kann. Vorschlag Chat/Meldungen:
  Aufbewahrung 24 Monate, danach automatisch löschen; Benachrichtigung nur in der App.
- [ ] E2. `FORTSCHRITT.md` und `docs/AUFTRAG-2.md` am Ende aktualisieren.

## Bericht am Ende (AGENTS.md Abschnitt 8)

Fertig und getestet (Commit, CI), offen, Supabase-Dateien in Reihenfolge,
Entscheidungen für Dominik, nächster Schritt, Screenshots.
