## 0. Freigabe von Dominik
> Selbstständig weiterarbeiten, ohne nach Zustimmung zu fragen. Commits und Pushes auf app-entwicklung sind erlaubt. **Auf Live wird nur nach Dominiks ausdrücklichem Wort „Veröffentlichen“ übertragen** – eine grüne CI allein genügt nicht. Anhalten nur, wenn Dominik wörtlich „STOPP“ schreibt. Andere Wörter (z. B. „chill“, „ok“, „warte“) sind kein Stopp. Nachfragen nur bei: Geld ausgeben, Verträge, Anträge, unumkehrbares Löschen.

# AGENTS.md – Regeln für jede KI, die an Kundario arbeitet

Gilt für FreeMilk, Claude und jedes andere Werkzeug. Vor jeder Arbeit lesen.
Inhaber: Dominik Böhm, Einzelgründer, arbeitet vom iPhone, kein Entwickler.

## 1. Rollen
- **Bauen:** FreeMilk.
- **Prüfen und beraten:** Claude (Tests, SQL-Updates vor dem Einspielen, Plan, Preise). Claude baut nicht, außer Dominik sagt es ausdrücklich.
- **Entscheiden und Supabase-Updates einspielen:** Dominik.
- Nie zu zweit gleichzeitig am selben Branch arbeiten.

## 2. Branches (wichtig)
- **Live** = `claude/auftragsassistent-website-jpkcpg` (GitHub Pages).
- Gearbeitet wird auf `app-entwicklung`. Auf Live erst übertragen, wenn die CI für genau diesen Commit grün ist **und Dominik ausdrücklich „Veröffentlichen“ schreibt**.
- `main` nicht benutzen. Keine Branches löschen.
- Vor jedem Push: `git pull --rebase`.

## 3. Ziel bis April 2027 (fest)
Handwerk und Hausverwaltung, dazu in dieser Reihenfolge:
1. Import aus HERO, plancraft, Lexware, CSV
2. ZUGFeRD (EN 16931) + KoSIT-Validator in der CI
3. GiroCode/EPC-QR auf Rechnungen
4. Bankabgleich per Upload (CSV, CAMT.053) mit automatischer Zuordnung. Nur Datum, Betrag, Verwendungszweck, Name speichern; nicht zugeordnete Umsätze nach 90 Tagen löschen. Kein Bankanbieter.
5. Wareneingang und Barcode-Scan per Handykamera
6. Bautagesbericht, Mängel, Teams/Kolonnen, Fahrzeiten, Überstundenkonto
7. GAEB-Export
8. Mieter-Meldung per QR am Objekt (Hausverwaltung)
9. Baustellen-Chat

Neue Ideen nicht bauen, sondern in `docs/NACH-LAUNCH.md` eintragen.

## 4. Verboten ohne ausdrückliche Freigabe von Dominik
- Kostenpflichtige Dienste, Konten, Käufe, Verträge (KI-Dienst, finAPI, SMTP, Domains, Supabase-Tarif)
- Anträge (ELSTER, ITSG, BaFin)
- Preise ändern
- Unumkehrbares Löschen (Branches, Tabellen, Daten)
- Rechtstexte als „geprüft“ veröffentlichen
- Behauptungen „GoBD-zertifiziert“, „ISO 27001“, „Server in Deutschland“ (richtig: Server in der EU)
- Geheimnisse (Schlüssel, Passwörter) in Code, Commits, Logs; echte Personendaten in Tests/Demo

## 5. Preise (Stand 04.12.2026, Entscheidung Dominik – Auftrag 3, Teil 4)
- **Kundario Start 39 €/Monat**: 1 Büro-Nutzer, 2 Montagekräfte; Anfrage → Angebot → Auftrag → Rechnung (E-Rechnung, GiroCode), Mahnung, Kunden, Termine, Zeiterfassung, Aufmaß, Montage-App
- **Kundario Pro 249 €/Monat**: 3 Büro-Nutzer, 10 Montagekräfte, **alle Funktionen inklusive** (Lager, Plantafel, GAEB/Datanorm, Bankabgleich, Automatisierung, Auswertungen, Hausverwaltung)
- Weiterer Büro-Nutzer 39 €, weitere Montagekraft 12 € (beide Pakete)
- Monatlich kündbar; bei Jahreszahlung 2 Monate gratis
- Einrichtung über Vertriebspartner 750 € einmalig; Selbsteinrichtung mit Assistent kostenlos
- Fristen-Service 5 € je Objekt/Monat, mindestens 10 Objekte
- Die Rolle „Außendienst 59 €“ entfällt; jede Kraft mit Büroarbeit zählt als Büro-Nutzer
- Edition Start ist auf der Website sichtbar (39 €); weitere Änderungen nur nach ausdrücklicher Freigabe von Dominik.

## 6. Qualität
- Zu jeder Funktion Tests. Vor jedem Push: `sh supabase/tests/lauf.sh` und `sh tools/alle_tests.sh`. Push auf Live nur bei grüner CI.
- Nie „getestet“ schreiben, wenn kein Test lief.
- Pro Bildschirm genau **einen** Hauptknopf; alle anderen Aktionen unter „Mehr …“.
- Kunde und Titel groß, Nummern klein.
- Bei neuen Nutzern keine leeren Kennzahlen wie „0,00 €“ oder „–“ anzeigen.
- Kontrast und Lesbarkeit sicherstellen; Tippflächen mindestens 44 × 44 px.
- Anfrage bis zum Senden eines Angebots in höchstens 6 Taps.
- Für jede geänderte Website-Seite einen iPhone-Screenshot mit 390 × 844 px im Sitzungsbericht dokumentieren.
- Datenbank-Änderungen als neue Migration **und** als `supabase/Kundario_Update_NNN.sql`, mehrfach ausführbar, auf frischem Postgres und auf dem vorherigen Stand getestet.
- Die App muss ohne das neue Update weiterlaufen, bis Dominik es eingespielt hat.
- Neue Lager- oder Buchungsdaten nie direkt überschreiben, immer als Bewegung buchen.
- Design 2027 nach Bikey-Vorbild: gemeinsame Werte nur in `css/design-2027.css` (eine Stelle für App, Portal, Demo inkl. Hausverwaltung/Makler, Website und Anmeldung). Hintergrund #F5F5F7 mit blauem Schleier (nie über Menüs), dunkel #0B0B0C, Systemschrift, Titel 34 px, Karten halbtransparent Radius 22–26, Glas-Blur nur Menüs/Kopf/Fenster/Eingaben, Hauptknopf schwarz als Pille (dunkel hell), Altes Rotbraun überall verboten, Orange nur Logo/aktiv/Plus, Rot/Gelb/Grün nur Signal, Bereichs-Icons 42×42 Radius 14 mit 16 % Tönung, Übergänge 150–250 ms, `prefers-reduced-motion` schaltet Bewegung ab. PC schwebende Glas-Seitenleiste, Handy schwebende Glas-Leiste unten plus runder Plus-Knopf. Keine Funktion und kein Menüpunkt entfällt durch Design.
- Website bewirbt nur, was läuft; alles andere als „geplant“ kennzeichnen.

## 7. Arbeitsweise
- Selbstständig durcharbeiten, nicht für Kleinigkeiten nachfragen.
- Offene Entscheidungen in `docs/ENTSCHEIDUNGEN.md` als „offen“ eintragen und mit dem nächsten Punkt weitermachen.
- Kleine Commits, oft pushen.

## 8. Bericht am Ende jeder Sitzung (in `FORTSCHRITT.md` und an Dominik)
Kurz, in einfacher Sprache:
- Fertig und getestet (mit Commit und CI-Ergebnis)
- Teilweise / offen
- **Supabase-Dateien, die Dominik einspielen muss, in Reihenfolge**
- Was Dominik entscheiden muss
- Nächster Schritt
