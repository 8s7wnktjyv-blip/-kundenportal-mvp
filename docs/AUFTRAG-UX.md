# Kundario – UX-Auftrag 1–9

Stand: 6. Dezember 2026. Dieser Auftrag dokumentiert die vereinbarten Änderungen für Website, App und Beispieldaten.

## Auftrag

1. **Anbieter-Check:** Kundario empfehlen, wenn Betrieb Handwerk und Büro in einem Programm führen möchte und das Monatsbudget mindestens 150 € beträgt. Bei einem Budget unter 150 € und bei „Nur Rechnungen und Buchhaltung“ weiterhin ehrlich passende Alternativen nennen. Wettbewerberpreise bleiben Wettbewerberangaben; Kundario-Tarife richten sich nach den freigegebenen Preisregeln.
2. **Kundenanrede:** Kunden können Herr, Frau, Familie, Firma oder „keine Angabe“ wählen. Ohne passende persönliche Anrede steht auf Angeboten „Sehr geehrte Damen und Herren,“; der Einleitungstext beginnt danach mit einem Großbuchstaben. Bis Supabase-Update 023 eingespielt ist, bleibt die App benutzbar und meldet, dass die Auswahl noch nicht gespeichert werden kann.
3. **Angebote und Rechnungen:** Je Status genau ein hervorgehobener Hauptknopf. Weitere Aktionen sind unter „Mehr …“ gebündelt. Auf einem Angebotsentwurf erscheint kein zusätzlicher „Zum Angebot“-Knopf.
4. **Mobile Navigation:** Der Assistent bleibt im Menü, nicht in der unteren Schnellzugriffsleiste. Für Geschäftsführung und Außendienst gibt es dort den Kalender; fürs Büro bleiben Rechnungen der Schnellzugriff.
5. **Vorgangslisten:** Kunde und Titel sind die gut lesbaren Hauptelemente; Nummern werden nachgeordnet und kleiner dargestellt.
6. **Anfragen:** Auf dem Handy standardmäßig Listenansicht statt Pipeline-Board. Kennzahlen ohne Daten werden ausgeblendet; Einzahl und Mehrzahl stimmen, z. B. „1 Anfrage“.
7. **Einstellungen:** Die Einstellungen sind in Betrieb, Rechnung & Steuer, Team, Anbindungen und Abo gegliedert.
8. **Meldungen und Dialoge:** Es wird jeweils nur eine Toast-Meldung angezeigt. Ein offener Dialog wird beim tatsächlichen Seitenwechsel geschlossen.
9. **Beispieldaten:** Beispielanfragen, Angebote, Positionen, Aufträge und Termine passen zum eingestellten Gewerk und bleiben klar als Beispieldaten gekennzeichnet.

## Dauerhafte UX- und Qualitätsregeln

- Pro Bildschirm genau ein Hauptknopf; weitere Aktionen unter „Mehr …“.
- Keine leeren Kennzahlen wie „0,00 €“ oder „–“.
- Tippflächen mindestens 44 × 44 px.
- Vom Erfassen einer Anfrage bis zum Senden eines Angebots höchstens sechs Taps.
- Geänderte Website-Seiten werden in der CI mit iPhone-Viewport 390 × 844 px fotografiert und als Artefakt im Sitzungsbericht vermerkt.
- Datenbankänderungen erhalten eine neue, wiederholbar ausführbare Migration und eine bytegleiche Datei `supabase/Kundario_Update_NNN.sql`. Die App muss bis zum Einspielen des Updates weiterlaufen.
- Preise und Preisregeln stehen in `AGENTS.md`; neue Website-Aussagen dürfen nur Funktionen versprechen, die verfügbar sind.
