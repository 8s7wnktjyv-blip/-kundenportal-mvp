# Kundario – UX-Auftrag 1–9

Stand: 1. Dezember 2026. Dieses Dokument beschreibt die vereinbarten Änderungen für Website, App und Beispieldaten. Es ist die fachliche Abnahmeliste; ein Eintrag gilt erst nach Umsetzung und erfolgreicher Prüfung als fertig.

## Auftrag und Abnahmekriterien

1. **Anbieter-Check und Preisvergleich**
   - Kundario nur empfehlen, wenn der Betrieb Handwerk und Büro in einem Programm führen möchte und mindestens 150 € Monatsbudget hat.
   - Bei geringerem Budget oder „Nur Rechnungen und Buchhaltung“ ehrlich passende Alternativen nennen. Bei „Nur Rechnungen“ zuerst ein Rechnungsprogramm empfehlen, nicht pauschal eine umfassende Handwerkersoftware.
   - 119 € bleibt als Wettbewerberpreis gekennzeichnet und darf nicht als Kundario-Preis erscheinen. Kundarios Tarife richten sich ausschließlich nach `AGENTS.md`.

2. **Kundenanrede und Angebotseinleitung**
   - Auswahlwerte: Herr, Frau, Familie, Firma und Keine Angabe.
   - Bei Herr, Frau oder Familie eine passende Anrede aus Ansprechpartner bzw. Kundennamen bilden. Wenn Anrede oder Name dafür nicht geeignet ist, „Sehr geehrte Damen und Herren,“ verwenden.
   - Den ersten Buchstaben der anschließenden Einleitung großschreiben; Zeilenumbrüche erhalten.
   - Bis Supabase-Update 023 eingespielt ist, App und Testmodus funktionsfähig halten. Das Feld bei fehlender Spalte deaktivieren und den Grund verständlich anzeigen. Kundario spielt Updates nicht selbst ein; Dominik spielt `supabase/Kundario_Update_023.sql` ein.
   - Druck/PDF und öffentliches Angebotsportal müssen dieselbe Anrede verwenden. Der Portal-RPC muss dafür die nötigen Kundendaten liefern.

3. **Angebote und Rechnungen**
   - In jeder Detailansicht und je Status genau eine hervorgehobene Hauptaktion anbieten; alle weiteren Aktionen, einschließlich Drucken, Export, Link und Löschen, unter „Mehr …“ bündeln.
   - Hauptaktion passend zum Status wählen. Bei einem Angebotsentwurf ist das „Angebot senden“; in der Ablauffolge darf kein zusätzlicher „Zum Angebot“-Knopf erscheinen.
   - Beim Bearbeiten bleibt „Speichern“ eine Nebenaktion. Die Rechnungsansicht erhält dieselbe statusgerechte Aufteilung.

4. **Mobile Navigation**
   - Der Assistent bleibt im Menü und ist nicht Teil der unteren Schnellzugriffsleiste.
   - Geschäftsführung und Außendienst erhalten dort den Kalender; fürs Büro bleiben Rechnungen der Schnellzugriff. Rollenrechte bleiben wirksam.

5. **Vorgangslisten**
   - In Anfrage-, Angebots-, Auftrags- und Rechnungsliste stehen Kunde und Titel bzw. Vorgangsart visuell im Vordergrund.
   - Vorgangsnummern sind sekundär und kleiner gesetzt; fehlende Kundendaten werden verständlich bezeichnet statt als leeres Feld ausgegeben.

6. **Anfragen und Kennzahlen**
   - Auf Mobilgeräten bis 860 px öffnet sich die Anfragenansicht standardmäßig als Liste. Eine ausdrücklich gespeicherte Ansichtspräferenz hat Vorrang.
   - Kennzahlen ohne zugrundeliegende Daten ausblenden, statt Nullbeträge oder leere Platzhalter zu zeigen.
   - Einzahl und Mehrzahl grammatisch richtig bilden, zum Beispiel „1 Anfrage wartet“ und „2 Anfragen warten“.

7. **Einstellungen**
   - Einstellungen in Betrieb, Rechnung & Steuer, Team, Anbindungen und Abo gliedern.
   - Formulare einer Unterseite speichern nur deren Felder; Speichern einer Teilgruppe darf Werte anderer Gruppen nicht leeren.
   - Anfrage-Link und Rechnungsprogramm-Integrationen ausschließlich unter Einstellungen → Anbindungen anzeigen, nicht auf jeder Einstellungs-Unterseite.

8. **Meldungen und Dialoge**
   - Maximal eine Toast-Meldung gleichzeitig anzeigen; eine neue ersetzt die bisherige.
   - Beim tatsächlichen Routenwechsel einen offenen Dialog schließen. Das bloße Neuzeichnen derselben Route darf den Dialog nicht schließen.
   - Beim Öffnen eines neuen Dialogs einen vorherigen Dialog schließen.

9. **Beispieldaten**
   - Beispielanfragen, Kunden, Angebote, Positionen, Aufträge und Termine passen zum im Betrieb eingestellten Gewerk.
   - Beispieldaten sind in Oberfläche und Testmodus als Beispiele erkennbar und dürfen keine echten Personendaten enthalten.

## Dauerhafte UX- und Qualitätsregeln

- Pro Bildschirm genau ein hervorgehobener Hauptknopf; weitere Aktionen unter „Mehr …“.
- Keine leeren Kennzahlen wie „0,00 €“ oder „–“.
- Tippflächen mindestens 44 × 44 px; Kontrast und Lesbarkeit sicherstellen.
- Vom Erfassen einer Anfrage bis zum Senden eines Angebots höchstens sechs Taps.
- Geänderte Website-Seiten werden in der CI bei 390 × 844 px fotografiert und als Artefakt für den Sitzungsbericht abgelegt.
- Datenbankänderungen erhalten eine neue, wiederholbar ausführbare Migration und eine bytegleiche Datei `supabase/Kundario_Update_NNN.sql`. Migration und Update müssen auf frischem Postgres und auf dem vorherigen Stand geprüft werden. Die App muss bis zum Einspielen des Updates weiterlaufen.
- Preise und Preisregeln stehen in `AGENTS.md`; Website-Aussagen dürfen nur Funktionen versprechen, die verfügbar sind.

## Abnahme

- Browser-Ende-zu-Ende-Prüfungen decken die Abnahmekriterien 1–9 ab; Datenbanktests prüfen Update 023 und seine erlaubten Anredewerte.
- Vor jedem Push laufen `sh supabase/tests/lauf.sh` und `sh tools/alle_tests.sh`. CI muss für den Commit grün sein, bevor Änderungen auf den Live-Branch übertragen werden.
- Nicht ausgeführte Prüfungen gelten als offen und dürfen nicht als bestanden gemeldet werden.


## Stand der Abnahme

Alle neun Punkte sind umgesetzt und haben eine Prüfung, die in der CI läuft (Job
„Oberfläche – Ende-zu-Ende im Browser“).

| Punkt | Umsetzung | Prüfung |
|---|---|---|
| 1 Anbieter-Check und Preisvergleich | `vergleich.html`, `preise.html`, `js/preisrechner.js` | `tools/e2e_website_preise.js`: 249 € aus `AGENTS.md`, „Nur Rechnungen“ → zuerst ein Rechnungsprogramm, unter 150 € keine Kundario-Empfehlung, 119 € nie als Kundario-Preis |
| 2 Kundenanrede und Angebotseinleitung | `app/js/kern.js`, `app/js/db.js`, Migration 023 | `tools/e2e_ux.js` („Kundenanrede wird gespeichert“, Portal-Anrede wie Druck und PDF), `supabase/tests/24_kunden_anrede_test.sql` |
| 3 Angebote und Rechnungen | `app/js/kern.js`, `app/js/geld.js` | `tools/e2e_ux.js` (genau ein hervorgehobener Hauptknopf je Status, Drucken und Übergabe unter „Mehr …“, Entwurf speichern als Nebenaktion) |
| 4 Mobile Navigation | `app/js/app.js` | `tools/e2e_ux.js` (Assistent nicht in der unteren Leiste, Geschäftsführung mit Kalender, Büro mit Rechnungen) |
| 5 Vorgangslisten | `app/js/kern.js` | `tools/e2e_ux.js` („Anfragenliste stellt den Kunden voran“, Titel und Kunde groß, „Kunde fehlt“ statt leerem Feld) |
| 6 Anfragen und Kennzahlen | `app/js/kern.js` | `tools/e2e_ux.js` (Einzahl und Mehrzahl, keine leeren Kennzahlen, Anfragenliste am Handy) |
| 7 Einstellungen | `app/js/mehr.js` | `tools/e2e_ux.js` (Unterseiten Betrieb, Rechnung & Steuer, Team, Anbindungen, Abo; nur eigene Felder gespeichert; Anbindungen nur dort) |
| 8 Meldungen und Dialoge | `app/js/ui.js` | `tools/e2e_ux.js` (höchstens eine Toast-Meldung, Dialog schließt beim Routenwechsel, neuer Dialog schließt den vorherigen) |
| 9 Beispieldaten | `app/js/ausbau.js`, `app/js/startpaket.js` | `tools/e2e_ux.js` (Beispielkunden mit Anrede, Beispiele passend zum Gewerk Elektro) |
