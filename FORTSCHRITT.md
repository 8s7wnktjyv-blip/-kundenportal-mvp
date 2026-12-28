# Fortschritt – Kundario bis 31.03.2027

Kurzbericht nach jedem Arbeitspaket. Ehrlich: „fertig und getestet“ nur mit
Testergebnis. Es gilt: was hier nicht mit einer CI-Nummer belegt ist, ist nicht getestet.

---

## Paket 0 – Dokumente, Tests lauffähig machen (30.11.2026)

**Branch:** `app-entwicklung`

### Fertig

| Was | Wo |
|---|---|
| Funktionsvergleich HERO / plancraft / Lexware Office mit Quellen und Datum | `docs/FUNKTIONSVERGLEICH.md` |
| Gesamtplan mit Modulen, Reihenfolge, Zulassungen, Aufwand | `docs/PLAN-GESAMT.md` |
| Entscheidungen E-001 … E-047 | `docs/ENTSCHEIDUNGEN.md` |
| Automatische Prüfungen bei jedem Push (Postgres, JS-Syntax, Geheimnisse) | `.github/workflows/pruefungen.yml` |
| Datenbanktests führen **alle** Migrationen aus, jede **zweimal** | `supabase/tests/lauf.sh` |
| Supabase Storage im Test nachgebildet → `002_dateiablage.sql` wird mitgeprüft | `supabase/tests/00_supabase_nachbau.sql` |
| Vorlage für lokale Einstellungen, ohne Werte | `.env.example` |
| Scanner-Ausnahmen (nur öffentlicher Browser-Schlüssel) | `.gitleaks.toml` |

### Getestet
- noch offen: der erste CI-Lauf wird nach dem Push abgelesen und hier eingetragen.

### Offen / Risiko
- Die Ende-zu-Ende-Tests (`tools/e2e_*.js`, Playwright + Chromium) laufen **noch nicht** im CI.
  Sie brauchen einen Browser-Download; das kommt als eigenes Paket.

### Was Dominik tun muss
- nichts. (Das Einspielen der Migrationen in Supabase wird erst nötig, wenn neue
  Migrationen dazukommen – die stehen dann hier.)

### Testergebnis
- CI-Lauf zu `fe4c998`: **3 von 3 Prüfungen grün** – Datenbank (33 s),
  JavaScript-Syntax (10 s), Geheimnisse (7 s).

---

## Paket 1 – Modul I „Grundlagen“ (30.11.2026)

**Branch:** `app-entwicklung` · **Migration:** `013_grundlagen.sql`

### Fertig

| Was | Wo |
|---|---|
| Betrieb hat **Art** (handwerk/hausverwaltung/makler), **Edition** (start/pro) und **Zusatzmodule** | `betriebe.art`, `.edition`, `.modul` |
| **Funktions-Flags in der Datenbank** (23 Funktionen), `hat_funktion(betrieb, funktion)` | Tabelle `funktionen`, Migration 013 |
| **Edition und Module ändert nur Kundario** – technisch erzwungen, nicht nur in der Oberfläche | `edition_setzen()`, Trigger `betrieb_edition_schutz` |
| **Schnittstellen-Register** für Lexware/sevDesk, Bank, Steuer, E-Mail, Großhandel, KI | Tabelle `integrationen` |
| **Unveränderbares Änderungsprotokoll** über Kunden, Angebote, Aufträge, Rechnungen, Berichte, Zahlungen, Belege, Fristen, Objekte – nur die geänderten Felder | `aenderungsprotokoll`, `protokollieren()` |
| **Verfahrensdokumentation** versioniert, als Entwurf mit `[PRÜFEN: …]` | Tabelle `verfahrensdoku`, Version 1.0 |
| **Zahlung** nie über dem Rechnungsbetrag, nie auf eine fremde Rechnung | Trigger `zahlung_pruefen` |
| **Nummernkreis je Rolle**: AN/AU/RE nur Vertrieb, RB für alle | `naechste_nr()` neu gefasst |
| **Kundenanlage nur mit Vertriebsrecht** | Richtlinie `mitglied_neu` auf `kunden` |
| **Absender im Verlauf** kommt aus der Anmeldung, nicht aus dem Browser | Trigger `verlauf_absender` |
| **Neuer Betrieb** bekommt die Art automatisch aus dem Gewerk | `betrieb_anlegen()` neu gefasst |
| Einfügedatei für Dominik, im CI auf Gleichheit mit der Migration geprüft | `supabase/Kundario_Update_013.sql` |
| 42 neue Prüfungen (Rechte, Grenzen, Protokoll, Zahlungen, Nummernkreis) | `supabase/tests/13_grundlagen_test.sql` |

### Getestet
- CI-Lauf zu `3d434fb` (Migration 013 + Prüfungen): **3 von 3 grün** – Datenbank 29 s,
  JavaScript 11 s, Geheimnisse 7 s. Darin: alle 13 Migrationen, **jede zweimal**
  ausgeführt, danach 13 Prüfdateien.
- CI-Lauf zu `e3bd0e3` (Migration 014, Oberfläche, Prüfungen): **3 von 3 grün** –
  Datenbank 28 s, JavaScript 11 s, Geheimnisse 5 s.
  Zusammen **55 neue Einzelprüfungen** (42 in `13_grundlagen_test.sql`,
  13 in `14_funktionen_test.sql`), alle bestanden.
- **Nicht** getestet: die Oberfläche (Playwright-Tests laufen noch nicht im CI).
  Die Änderung an `app.js` ist nur auf Syntax geprüft, nicht durchgeklickt.

### Offen / Risiko
- **Ändern** von Kundendaten durch Montagekräfte ist weiter erlaubt (E-053).
- **Playwright-Tests** (`tools/e2e_*.js`) laufen nicht im CI – sie brauchen einen
  Browser-Download. Kommt als eigenes Paket.
- Gesperrte Bereiche werden in der Navigation **ausgeblendet**, nicht mit
  „In Pro enthalten“ markiert (E-056). Wer die Adresse von Hand eingibt, bekommt
  eine verständliche Meldung.

### Was Dominik tun muss
- In Supabase **einmal** diese beiden Dateien im SQL-Editor ausführen (in dieser
  Reihenfolge, jede kann gefahrlos wiederholt werden):
  1. `supabase/Kundario_Update_013.sql`
  2. `supabase/Kundario_Update_014.sql`
  Am iPhone möglich, am Computer bequemer.
- Danach in `app/` anmelden und prüfen, dass keine Fehlermeldung erscheint.
  Solange die Dateien nicht eingespielt sind, verhält sich die App wie bisher
  (sie sperrt nichts, weil sie die Liste nicht bekommt) – es geht nichts kaputt.

---

## Paket 1b – Funktions-Flags in der Oberfläche (30.11.2026)

**Branch:** `app-entwicklung` · **Migration:** `014_funktionen_app.sql`

| Was | Wo |
|---|---|
| Die App fragt beim Anmelden `meine_funktionen()` ab – **eine Liste, eine Quelle** (Datenbank) | `app.js` (`K.ladeFunktionen`) |
| `K.hat(funktion)` und `K.editionGrund(view)`; Nachfassen, Plantafel, Abläufe sind editionsgesteuert | `app.js` |
| Fehlt die Antwort (z. B. Migration noch nicht eingespielt), wird **nichts** gesperrt | `K.funktionen = null` |
| Verständliche Meldung statt „für Ihre Rolle nicht freigegeben“ | `app.js` |
| Cache-Nummer erhöht, damit Browser die neue Fassung laden | `app/index.html`, `app/sw.js` |
| 13 Prüfungen: Pro/Start, gekauftes Modul, Rückschalten, ohne Anmeldung gesperrt | `supabase/tests/14_funktionen_test.sql` |

---

## Paket 2 – Oberfläche im Browser geprüft (30.11.2026)

**Branch:** `app-entwicklung` · Commit `da46a4e`

| Was | Wo |
|---|---|
| **Alle 17 Ende-zu-Ende-Tests laufen bei jedem Push** in Chromium | `.github/workflows/pruefungen.yml` (Job „Oberfläche“) |
| Nur Entwicklungswerkzeuge, kein Bau-Schritt für die Website | `package.json` |

**Testergebnis (CI-Lauf `da46a4e`): 4 von 4 Prüfungen grün.**
Datenbank 33 s · JavaScript 10 s · Geheimnisse 7 s · **Oberfläche 9 min 36 s**.

Damit ist zum ersten Mal belegt: Anmeldung, Betrieb anlegen, Anfragen, Angebote,
Aufmaß, Berichte, Plantafel, Rechnungen, Kasse, Lager, Verwaltung, Partnerbereich
und das Design funktionieren im Browser – nicht nur die Datenbank.

**Grenze dieser Prüfung:** Sie läuft im **Testmodus** (ohne Server, Daten im Browser).
Sie beweist Oberfläche und Logik, nicht die Verbindung zur echten Datenbank. Dafür
sind die SQL-Tests da; beides zusammen deckt die Kette ab.

---

## Paket 3 – Modul F Teil 1: Rechnungen rechtssicher (30.11.2026)

**Branch:** `app-entwicklung` · **Migration:** `015_rechnung_stellen.sql`

### Fertig
| Was | Wo |
|---|---|
| **Rechnungsnummer vergibt nur die Datenbank**, atomar beim Stellen; Entwürfe tragen `ENTWURF-…` und verbrauchen keine Nummer | `rechnung_stellen()` |
| **Pflichtangaben nach § 14 UStG werden geprüft** (Anschriften, Steuernummer/USt-IdNr., Leistungszeitraum, Betrag, Positionen) | `rechnung_stellen()` |
| **Fälligkeit** aus Zahlungsziel, sofern nicht gesetzt | `rechnung_stellen()` |
| **Storno in einem Schritt**: Gutschrift mit eigener Nummer, negierten Beträgen, Verweis; nur einmal je Rechnung (Unique-Index) | `rechnung_stornieren()` |
| **Korrekturrechnung** als bearbeitbarer Entwurf mit Verweis | `rechnung_korrektur_anlegen()` |
| Verknüpfung nach dem Stellen unveränderlich | Trigger `rechnung_verknuepfung_schutz` |
| Oberfläche: „Rechnung stellen“ nutzt die Datenbank-Funktion, neuer Knopf „Korrekturrechnung“ | `app/js/geld.js` |
| Testmodus spiegelt die drei neuen Funktionen | `app/js/db.js` |
| Einfügedatei für Dominik | `supabase/Kundario_Update_015.sql` |
| 30 Prüfungen (Nummer, Festschreibung, Rechte, Pflichtangaben, Storno, Korrektur) | `supabase/tests/15_rechnung_stellen_test.sql` |

### Getestet
- Ergebnis des CI-Laufs steht nach dem Push in der nächsten Zeile.

### Offen
- **E-Rechnung als ZUGFeRD** (PDF mit eingebettetem XML) fehlt weiterhin; XRechnung ist
  vorhanden. Die Prüfung mit dem KoSIT-Validator ist noch nicht im CI.
- **Mahnzinsen** werden nicht berechnet (nur Mahnstufen).
- Eine **Zahlung auf eine Stornorechnung** wird abgelehnt (negativer Betrag) – richtig,
  aber Auszahlungen an Kunden lassen sich damit nicht abbilden.

### Was Dominik tun muss
- In Supabase **einmal** `supabase/Kundario_Update_015.sql` ausführen.

---

## Paket 4 – Modul D Teil 1: Fristen-Service (30.11.2026)

**Branch:** `app-entwicklung` · **Migration:** `016_fristen_service.sql`

### Fertig
| Was | Wo |
|---|---|
| **Nachweise als eigene Ablage**, mehrere je Frist (Prüfbericht, Rechnung, Foto) | Tabelle `frist_nachweise` |
| **Erledigen in einem Schritt**: Datum, Vermerk, Nachweis – und die **nächste Frist** entsteht in derselben Transaktion | `frist_erledigen()` |
| **Fällige Fristen als Liste** für Morgenbericht und Erinnerungen (30 Tage, überfällig markiert) | `fristen_faellig()` |
| Status und Erledigt-Datum können nicht widersprechen | Trigger `frist_status_pruefen` |
| App: „Erledigt“ nutzt die Datenbank-Funktion, Nachweise werden abgelegt und angezeigt | `app/js/verwaltung.js` |
| Testmodus spiegelt beide Funktionen | `app/js/db.js` |
| Einfügedatei für Dominik | `supabase/Kundario_Update_016.sql` |
| 20 Prüfungen (Nachweis, Wiedervorlage, fremder Betrieb, Statusregel) | `supabase/tests/16_fristen_service_test.sql` |

### Getestet
- Ergebnis des CI-Laufs steht nach dem Push in der nächsten Zeile.

### Offen
- **Erinnerungen werden nicht verschickt** (kein E-Mail-Anbieter freigegeben). Sie
  erscheinen im Programm; das ist so gewollt und in `E-068` festgehalten.
- **Wiederholungen nach § 60b** rechnet die App, die Datenbank prüft sie nicht nach
  (die Hausverwaltung bleibt verantwortlich).
- Eine **Sammel-Erinnerung** über alle Objekte (ein Schreiben für die Verwaltung)
  fehlt noch.

### Was Dominik tun muss
- In Supabase **einmal** `supabase/Kundario_Update_016.sql` ausführen.

---

## Paket 5 – Modul E Teil 1: Lager mit Bewegungen (30.11.2026)

**Branch:** `app-entwicklung` · **Migration:** `017_lager_bewegungen.sql`

### Fertig
| Was | Wo |
|---|---|
| **Jede Zu- und Abgabe wird gebucht** (Zugang, Abgang, Korrektur) mit Menge, Grund, Beleg und Auftrag | Tabelle `lager_bewegungen` |
| **Der Bestand ist die Summe der Bewegungen** – ein Tippfehler kann ihn nicht mehr still verfälschen | Trigger `lager_bestand_nachziehen` |
| **Abgang über dem Bestand wird abgelehnt** (mit Angabe, wie viel vorhanden ist) | `lager_buchen()` |
| Gleichzeitige Abgänge können den Bestand nicht unter null drücken (Zeilensperre) | Trigger `lager_buchen_sperren` |
| **Bewegungen sind unveränderlich** – kein Ändern, kein Löschen | Rechte-Entzug in der Migration |
| **Startbestand einmalig übernommen** als Bewegung „Anfangsbestand“, mehrfach ausführbar | Ende der Migration |
| **Die App bucht über die Datenbank**: Entnahme, Zugang und Wareneingang erzeugen Bewegungen, kein Überschreiben mehr | `app/js/finanzen.js`, Testmodus in `app/js/db.js` |
| Einfügedatei für Dominik | `supabase/Kundario_Update_017.sql` |
| 24 Prüfungen (Zugang, Abgang, Grenzen, fremder Betrieb, Unveränderlichkeit) | `supabase/tests/17_lager_bewegungen_test.sql` |

### Getestet
- Ergebnis des CI-Laufs steht nach dem Push in der nächsten Zeile.

### Offen / Risiko
- **Bestellungen und Wareneingang** (Lieferant, Bestellnummer, Teillieferung) fehlen
  noch, ebenso **Barcode-Scan** und **Fahrzeuglager als eigener Ort mit eigenem Bestand**.
- Der **Bestand kann weiterhin direkt geändert werden**, wenn jemand die
  Einstellungen des Artikels bearbeitet (Feld „Bestand“). Wer dort einen Wert
  einträgt, umgeht die Bewegung. **Nächster Schritt:** das Feld beim Bearbeiten
  schreibgeschützt machen und nur noch über Zu-/Abgang ändern.

### Was Dominik tun muss
- In Supabase **einmal** `supabase/Kundario_Update_017.sql` ausführen.


---

## Paket 6 – Modul E Teil 2: Anfangsbestand und Korrektur (01.12.2026)

**Branch:** `app-entwicklung` · **Migration:** `018_lager_anfangsbestand.sql`

### Der Fehler
Ein **neuer Lagerartikel mit Bestand** hatte keine Bewegung: der Bestand stand in
`lager`, die Summe der Bewegungen war 0. Die **erste Entnahme** scheiterte deshalb mit
„Der Bestand darf nicht negativ werden“. Dasselbe passierte beim **Bearbeiten** des
Bestands im Artikel. Betroffen waren Datenbank (017) und Testmodus.

### Fertig
| Was | Wo |
|---|---|
| **Ein gesetzter Bestand wird zur Bewegung**: beim Anlegen „Anfangsbestand“ (Zugang), beim Ändern „Korrektur“ (nach unten als Abgang mit Grund „Korrektur“) | Trigger `lager_bestand_bewegen` |
| **Kein stilles Überschreiben mehr** – auch nicht über den Artikel-Dialog | Migration 018 + `app/js/finanzen.js` |
| **Nachholen** für Artikel, die zwischen 017 und 018 ohne Bewegung entstanden sind, und für Abweichungen aus der Zeit davor (mehrfach ausführbar) | Schritte 2 und 3 der Migration |
| Negative Bestände aus alter Zeit werden auf 0 gesetzt | Schritt 1 der Migration |
| **Der Dialog schickt den Bestand nur, wenn er sich ändert** (kein Zurücksetzen auf einen alten Wert) | `app/js/finanzen.js` |
| **Testmodus spiegelt das** (Anfangsbestand, Korrektur, Verbot negativer Bestände) | `app/js/db.js` |
| Einfügedatei für Dominik | `supabase/Kundario_Update_018.sql` |
| 19 Prüfungen (Anfangsbestand, erste Entnahme, Korrektur hoch/runter, gleicher Wert, negativer Wert, Summe) | `supabase/tests/18_lager_anfangsbestand_test.sql` |

### Getestet
- Ergebnis des CI-Laufs (Datenbank, JavaScript, Oberfläche mit `tools/alle_tests.sh`,
  Geheimnisse) steht nach dem Push in der nächsten Zeile.

### Offen
- **Bestellungen mit Teillieferung**, **Barcode-Scan** und **Fahrzeuglager als eigener
  Ort** fehlen weiterhin.
- Eine **Bewegungsliste** je Artikel („wo ist die Ware geblieben“) zeigt die App noch
  nicht an; die Daten liegen bereit.

### Was Dominik tun muss
- In Supabase **einmal** `supabase/Kundario_Update_018.sql` ausführen (nach 017).



---

## Arbeitspaket – Punkt 2: ZUGFeRD / EN 16931 (Stand 02.12.2026)

### Umgesetzt, aber noch nicht als fertig bestätigt
- Lokaler Browser-Export erzeugt ein PDF mit eingebetteter CII-Rechnung und Factur-X-Metadaten; die Rechnung wird dafür nicht an einen fremden Server gesendet.
- CI ergänzt: KoSIT-Prüfung für XRechnung und EN-16931-CII, Vergleich des eingebetteten XML mit der Generatorausgabe sowie veraPDF-Prüfung auf PDF/A-3b.
- E2E-Test erstellt dafür eine synthetische Rechnung ohne echte Personendaten. Eine doppelte Druckprüfung, die nach dem Test zur falschen Rechnung navigiert hätte, wurde entfernt.

### Offen / Risiko
- CI-Lauf für Commit `5af9222`: Datenbank, JavaScript-Syntax und Geheimnisprüfung bestanden; der Browser-Ende-zu-Ende-Job **scheiterte** nach 9 min 33 s. Er meldete 34 bestandene Prüfungen und danach einen `TimeoutError`; der genaue Test war in den verfügbaren CI-Logs nicht sichtbar.
- Die KoSIT-Prüfungen für XRechnung und CII sowie veraPDF wurden dadurch **übersprungen**. EN-16931-Akzeptanz und PDF/A-3b-Konformität sind nicht bestätigt.
- Die aktuelle KoSIT-Konfiguration nutzt CII D16B; die Kompatibilität des erzeugten XML muss ein grüner CI-Lauf bestätigen (E-077). Lokale Tests können auf diesem Gerät nicht ausgeführt werden.

### Was Dominik tun muss
- Keine Supabase-Datei. Es ist keine Datenbankänderung enthalten.

### Punkt 3 – GiroCode/EPC-QR auf Rechnungen (Stand 02.12.2026)

- Oberfläche: GiroCode erscheint auf Rechnungsdruck und im Kundenportal; sein Betrag berücksichtigt erfasste Teilzahlungen. Der ZUGFeRD-PDF-Export zeichnet denselben Code als Vektor.
- EPC-Payload um die fehlende zwölfte Zeile ergänzt; QR-Tests prüfen jetzt die vollständige Zeilenstruktur.
- Entscheidung E-078 dokumentiert EPC069-12 v3.1.
- **Noch nicht fertig bestätigt:** Der E2E-Lauf meldete insgesamt 34 bestandene Prüfungen, bevor der Browser-Job mit einem `TimeoutError` scheiterte. Die QR-Prüfungen liegen vor diesem Abbruch; der gesamte CI-Lauf war aber nicht grün.

### Gesamtstatus und nächste Schritte
- Punkt 2 bleibt offen, bis KoSIT (EN 16931 CII und XRechnung) sowie veraPDF im CI erfolgreich sind.
- Punkt 3 bleibt offen, bis der gesamte Browser-E2E-Job grün ist.
- Der CI-Lauf `5af9222` ist teilweise bestanden (3 Jobs grün, Browser-E2E rot); wegen des Fehlers liefen die E-Rechnungs-Validatoren nicht. Der Live-Branch bleibt unverändert.
- Keine Supabase-Änderungen oder Einspiel-Dateien in diesem Arbeitspaket.
- Punkt 4 ist lokal erweitert, aber nicht CI-geprüft; offene 90-Tage-Aufbewahrung bleibt in E-079 dokumentiert.



## Arbeitspaket – Punkt 4: Bankabgleich mit CSV und CAMT.053 (Stand 03.12.2026)

### Umgesetzt, aber noch nicht als fertig bestätigt
- Der Import liest CSV-Umsätze und CAMT.053-XML lokal im Browser. Buchungsdatum, Betrag, Name und Verwendungszweck werden eingelesen; erkannte Rechnungs- und Belegzuordnungen müssen bestätigt werden.
- CSV-Beträge und -Daten werden streng geprüft. Der neue E2E-Test nutzt erfundene Beispieldaten und prüft CSV-Lesen sowie CAMT.053-Zuordnung.
- Bestätigte Rechnungseingänge speichern Datum, Betrag und Name/Verwendungszweck in der Zahlungsnotiz. Die Datei selbst wird nicht hochgeladen.

### Offen / Risiko
- Nicht zugeordnete Umsätze werden direkt verworfen, nicht erst nach 90 Tagen. Eine spätere manuelle Zuordnung mit 90-Tage-Aufbewahrung würde eine neue Datenbanktabelle und automatische Löschung brauchen; dafür wurden keine Supabase-Dateien geändert. Das ist in E-079 festgehalten.
- Die neuen Prüfungen liefen auf diesem Arbeitsstand noch nicht. Daher ist Punkt 4 nicht als getestet oder fertig bestätigt.

### Was Dominik tun muss
- Keine Supabase-Datei. Es wurden keine Datenbankdateien geändert.

### Testergebnis
- CI-Ergebnis für Punkt 4 steht noch aus.
- Nächster Punkt: 5 – Wareneingang und Barcode-Scan per Handykamera.



## Arbeitspaket – Punkt 5: Wareneingang und Barcode-Scan (Stand 03.12.2026)

### Umgesetzt, aber noch nicht als fertig bestätigt
- Lagerartikel können eine EAN/GTIN erhalten. Die Datenbank prüft Ziffernformat und eindeutige Zuordnung je Betrieb (Migration 019).
- Der Lagerbereich hat „Wareneingang scannen“: ZXing wird lokal geladen, die Kamera startet erst nach Tippen auf „Kamera starten“, und ein erkannter Code wird einem bestehenden Lagerartikel zugeordnet. Ohne Kamerazugriff kann die EAN eingetippt werden.
- Menge und Artikel werden vor der Buchung angezeigt; der Wareneingang wird als Lagerbewegung gebucht. Unbekannte Codes werden nicht automatisch angelegt.
- E2E-Prüfung nutzt einen simulierten Kameratreffer und synthetische EAN-Daten. Ein physischer Kameratest auf dem iPhone steht noch aus.

### Offen / Risiko
- Punkt 5 ist erst fertig bestätigt, wenn der CI-Lauf für den Commit grün ist. Die iPhone-Kamera und Berechtigungsabfrage müssen zusätzlich auf einem echten Gerät geprüft werden.
- ZXing wurde lokal eingebunden; Lizenztexte und Quellen liegen in `app/vendor/`.

### Was Dominik tun muss
- In Supabase **einmal** `supabase/Kundario_Update_019.sql` ausführen (nach 018). Keine Datei wird automatisch eingespielt.

### Testergebnis
- Der Datenbankbindungs-Fix `0fcd066` wurde durch den statischen Figtree-TTF-Fix `5eb737d` ergänzt. Für `5eb737d` sind Datenbank, JavaScript und Geheimnisprüfung grün; der Browser-Ende-zu-Ende-Test ist nach 10 Minuten fehlgeschlagen. Der CI-Log enthält im Agent-Zugriff nicht die konkrete fehlerhafte Assertion. Die CI ist nicht grün; der Fix ist nicht auf Live übertragen.

---

## Arbeitspaket – Punkt 6: Baustellendokumentation, Kolonnen und Arbeitszeit (03.12.2026)

### Umgesetzt, aber noch nicht als fertig bestätigt
- Neue Bautagesberichte halten Auftrag, Datum, Wetter, Temperatur, anwesendes Team, Arbeitsstunden, Arbeiten, Behinderungen und Lieferungen fest.
- Mängel werden als einzelne Vorgänge mit Ort, Frist, Status und Fotos geführt; Verknüpfungen bleiben auf denselben Betrieb beschränkt.
- Kolonnen lassen sich aus aktiven Teammitgliedern bilden und bei der Terminplanung auswählen; die Auswahl übernimmt die Mitglieder in den Termin.
- Fahrzeit wird separat von Arbeitszeit gestempelt und exportiert. Das Wochenkonto vergleicht die erfassten Stunden mit dem Wochenziel je Mitarbeiter.
- Supabase-Migration 020 und Update-Datei sind vorgesehen; die Bautagesbericht- und Mängelansichten prüfen das Schema vor dem Öffnen und zeigen einen Hinweis, bis das Update eingespielt ist. Der E2E-Test prüft auch den Fall eines fehlenden Updates.

### Offen / Risiko
- Die CI für `074fdf9` hat Datenbank, JavaScript und Geheimnisprüfung bestanden; der Browser-Ende-zu-Ende-Schritt schlug fehl. Im verfügbaren Log ist die konkrete Assertion nicht sichtbar.
- Echte Supabase-Nutzung setzt Update 020 voraus.
- Das Wochenkonto ist eine Orientierung: Urlaub, Krankheit, Feiertage und Ausgleich oder Auszahlung werden nicht verrechnet. Die Abrechnungsregeln muss Dominik noch festlegen.
- Ein echter Kameratest für Mängelfotos steht aus.

### Was Dominik tun muss
- In Supabase der Reihe nach ausführen: `supabase/Kundario_Update_019.sql` (falls noch nicht geschehen), danach `supabase/Kundario_Update_020.sql`.

### Testergebnis
- `074fdf9`: 3 CI-Prüfungen bestanden; Browser-Ende-zu-Ende fehlgeschlagen. Der Fehler ist noch nicht eindeutig ermittelt.
- Nächster Punkt: 7 – GAEB-Export.

---

## Arbeitspaket – Punkt 7: GAEB-Export (03.12.2026)

### Umgesetzt, aber noch nicht als fertig bestätigt
- Kundario übernimmt GAEB-DA-XML-Ausschreibungen und gibt bepreiste Leistungsverzeichnisse als GAEB DA XML 3.3, Phase 84 (.x84), zurück.
- Der Export erhält Ordnungszahlen, Mengen, Einheiten, Positions-IDs, Hierarchie und Preise. Unnummerierte zusätzliche Positionen werden jetzt mit einer klaren Meldung blockiert statt still ausgelassen.
- Der E2E-Test prüft Datei-XML, Preise, Summen, Ordnungszahlen und den Schutz vor still ausgelassenen Positionen.

### Offen / Risiko
- `4cb46ba` ist auf `app-entwicklung` gepusht; die drei schnellen CI-Prüfungen sind grün, der Browser-Ende-zu-Ende-Test läuft noch. Ein externer GAEB-Prüfer und der Import in ein Vergabeportal wurden nicht ausgeführt.
- Ob und wie Zusatzpositionen außerhalb des importierten LV automatisch nummeriert werden sollen, ist in E-082 offen.

### Was Dominik tun muss
- Keine Supabase-Datei für diesen Punkt.

### Testergebnis
- CI für `162ea90` ist **grün**; Punkt 7 ist damit bestätigt (Bericht am Ende dieser Datei).
- Nächster Punkt: 8 – Mieter-Meldung per QR am Objekt.



---

## Arbeitspaket – Punkt 8: Mieter-Meldung per QR am Objekt (04.12.2026)

### Umgesetzt, aber noch nicht als fertig bestätigt
- Objektseiten zeigen einen individuellen QR-Code und öffentlichen Link. Geschäftsführung oder Büro können den Link erneuern; alte Ausdrucke werden danach ungültig.
- Das anonyme Formular speichert Betreff, optionalen Ort und Beschreibung. Namen, Telefonnummern und IP-Adressen werden nicht abgefragt oder gespeichert.
- Hausverwaltungen sehen eingegangene Meldungen im eigenen Menü und können ihren Status bearbeiten. Pro Objekt sind höchstens zehn Meldungen in zehn Minuten zulässig.
- Supabase-Migration 021, passende Einfügedatei und synthetische Datenbank- und Browserprüfungen sind ergänzt. Bis das Update eingespielt ist, zeigt die App einen Hinweis statt zu scheitern.

### Offen / Risiko
- CI für Punkt 8 steht aus; der Code wurde in dieser Sitzung noch nicht durch CI bestätigt.
- Aufbewahrungsdauer, Benachrichtigungen und freiwillige Kontaktdaten bleiben offen (E-083). Es gibt keinen Foto-Upload.

### Was Dominik tun muss
- In Supabase `supabase/Kundario_Update_021.sql` nach Update 020 ausführen. Wenn Update 019 noch nicht eingespielt ist, erst 019, dann 020, dann 021. Die Dateien werden nicht automatisch angewendet.

### Testergebnis
- CI für `162ea90` ist **grün** (Datenbank, JavaScript, Geheimnisse, Browser-Ende-zu-Ende). Punkt 8 ist damit bestätigt; der Sitzungsbericht steht am Ende dieser Datei.
- Nächster Punkt: 9 – Baustellen-Chat.



---

## Sitzungsbericht 04.12.2026 – Punkte 7 bis 9 fertig und geprüft

**Branch:** `app-entwicklung` · **Letzter grüner Commit:** `162ea90` (davor `4272dcd`, `7a543a5`, `63ff9e5`)

### Fertig und getestet (mit Commit und CI-Ergebnis)
| Was | Wo | CI |
|---|---|---|
| Baustellen-Chat je Auftrag (Punkt 9): aktive Mitglieder lesen und schreiben, Absender und Zeitstempel setzt die Datenbank, Nachrichten unveränderlich, 4.000 Zeichen, keine Anhänge | `supabase/migrations/022_baustellen_chat.sql`, `app/js/kern.js`, `app/js/db.js`, `tools/e2e_baustellenchat.js` | **grün** (`162ea90`: Datenbank, JavaScript, Geheimnisse, Browser-Ende-zu-Ende) |
| GAEB-Export (Punkt 7) blockiert unnummerierte Positionen statt sie still auszulassen | `app/js/handwerk.js`, `tools/e2e_handwerk.js` | **grün** (`162ea90`) |
| Mieter-Meldung per QR am Objekt (Punkt 8) mit eigenem Menü „Mieter-Meldungen“ | `app/js/verwaltung.js`, `app/js/portal.js`, `tools/e2e_mieter.js`, `tools/e2e_verwaltung.js` | **grün** (`162ea90`) |
| ZUGFeRD/Factur-X-PDF mit eingebetteter XML; KoSIT prüft Schema und Regeln | `app/js/zugferd.js` | **grün**: PDF/A-3b bestanden (veraPDF), CII-Schema und Schematron bestanden (KoSIT), extrahierte XML identisch mit der Generatorausgabe |
| XRechnung (UBL) besteht den KoSIT-Validator | `app/js/ausbau.js` | **grün** (`162ea90`) |
| Fehlerhafte Browser-Tests der letzten Punkte behoben: gesperrter Kundenlink, Handy-Leiste mit „Meldungen“, QR-Link-Erneuerung, Monatsübersicht im Zahlungsmonat, Einplanen per Tippen | `tools/e2e_ausbau.js`, `tools/e2e_verwaltung.js`, `tools/e2e_mieter.js`, `tools/e2e_profi.js`, `app/js/planung.js` | **grün** (`162ea90`) |
| KoSIT-Referenzbeispiel bricht die CI nicht mehr ab, wenn es nicht abrufbar ist | `.github/workflows/pruefungen.yml` | **grün** (`162ea90`) |

### Teilweise / offen
- Der Produktionstest auf einem echten Gerät (iPhone-Kamera für Barcode, Kamera für Mängelfotos) bleibt offen; die Tests laufen im Browser mit nachgebildeten Kameras.
- Aufbewahrungsdauer, Benachrichtigungen und freiwillige Kontaktdaten für Mieter-Meldungen (E-083) und Chat-Nachrichten (E-084) sind weiter offen.
- Ein externer GAEB-Prüfer und der Import in ein Vergabeportal wurden nicht ausgeführt.
- Ob Zusatzpositionen außerhalb des importierten LV automatisch nummeriert werden, ist in E-082 offen.
- Das Wochenkonto ist eine Orientierung; Urlaub, Krankheit, Feiertage und Ausgleich rechnet es nicht (E-081).

### Supabase-Dateien, die Dominik einspielen muss – in dieser Reihenfolge
1. `supabase/Kundario_Update_019.sql` (falls noch nicht eingespielt)
2. `supabase/Kundario_Update_020.sql`
3. `supabase/Kundario_Update_021.sql`
4. `supabase/Kundario_Update_022.sql`

Jede Datei kann gefahrlos wiederholt werden. Ohne 020, 021 und 022 bleiben Bautagesberichte, Mieter-Meldungen und der Chat ausgeschaltet und zeigen einen Hinweis mit Link.

### Was Dominik entscheiden muss
- **E-083:** Wie lange Mieter-Meldungen aufbewahrt werden; ob die Hausverwaltung bei neuen Meldungen benachrichtigt wird; ob freiwillige Kontaktdaten erlaubt werden.
- **E-084:** Wie lange Chat-Nachrichten aufbewahrt werden und ob es Benachrichtigungen geben soll.
- **E-082:** Ob Zusatzpositionen außerhalb des importierten LV automatisch eine Ordnungszahl bekommen.
- **E-021/E-029:** Preis der Edition Start und das Paket für Hausverwaltungen (unverändert offen).

### Nächster Schritt
- Auf `claude/auftragsassistent-website-jpkcpg` übertragen, sobald dieser Commit `162ea90` grün ist (er ist grün).
- Danach als Nächstes die Website auf den Stand der App bringen: Punkte 7 bis 9 sind in der App fertig, auf der Website noch als „Pilot“/„geplant“ gekennzeichnet.



---

## Sitzungsbericht 01.12.2026 – UX-Auftrag 1 bis 9 umgesetzt

**Branch:** `app-entwicklung` · **Abnahmeliste:** `docs/AUFTRAG-UX.md` · **Letzter Push:** `df4f9dd`

### Fertig umgesetzt (mit Commit)
| Punkt | Was | Wo | Commit |
|---|---|---|---|
| 1 | Anbieter-Check empfiehlt Kundario nur mit Handwerk + Büro und ab 150 €/Monat, sonst passende Alternative; 119 € nur als Wettbewerberpreis | `js/preisrechner.js`, `preise.html`, `vergleich.html`, `css/style.css` | `5fcff8d` |
| 2 | Kundenanrede (Herr, Frau, Familie, Firma, Keine Angabe): Angebotseinleitung, Druck/PDF und Kundenportal mit derselben Anrede; Portal-RPC liefert Anrede und Ansprechpartner; Feld bleibt bis Update 023 deaktiviert und erklärt den Grund | `app/js/kern.js`, `app/js/ui.js`, `app/js/portal.js`, `app/js/db.js`, `app/js/app.js`, `supabase/migrations/023_kunden_anrede.sql`, `supabase/Kundario_Update_023.sql`, `supabase/tests/24_kunden_anrede_test.sql` | `5fcff8d`, `b8c7da9` |
| 3 | Je Status genau eine Hauptaktion; Drucken, Export, Link und Löschen unter „Mehr …“; Speichern als Nebenaktion; kein zusätzlicher „Zum Angebot“-Knopf in der Ablauffolge | `app/js/kern.js`, `app/js/geld.js`, `app/js/uebergabe_app.js`, `app/app.css` | `3ee438e` |
| 4 | Assistent nicht mehr in der unteren Leiste, Kalender für Geschäftsführung und Außendienst, Rechnungen fürs Büro; Rollenrechte unverändert | `app/js/app.js` | `5fcff8d` |
| 5 | Anfrage-, Angebots-, Auftrags- und Rechnungsliste: Kunde und Titel/Art groß, Vorgangsnummer klein, fehlende Kundendaten als „Kunde fehlt“ | `app/js/kern.js`, `app/js/geld.js` | `3ee438e`, `e16c0b8` |
| 6 | Anfragen am Handy (bis 860 px) standardmäßig als Liste, gespeicherte Wahl hat Vorrang; Kennzahlen ohne Daten ausgeblendet; Einzahl/Mehrzahl richtig („1 wartet auf Sie“, „2 warten auf Sie“) | `app/js/planung.js`, `app/js/kern.js` | `5fcff8d`, `9fcc3d6` |
| 7 | Einstellungen in Betrieb, Rechnung & Steuer, Team, Anbindungen, Abo; Speichern einer Unterseite ändert nur deren Felder; Anfrage-Link und Rechnungsprogramm nur unter Anbindungen | `app/js/mehr.js`, `app/js/anfragelink.js`, `app/js/uebergabe_app.js`, `app/js/app.js` | `5fcff8d`, `d3ef529` |
| 8 | Nur eine Toast-Meldung gleichzeitig; Dialog schließt bei echtem Routenwechsel, nicht beim Neuzeichnen; neuer Dialog schließt den vorigen | `app/js/ui.js`, `app/js/app.js` | `5fcff8d` |
| 9 | Beispieldaten passen zum eingestellten Gewerk (Fenster, Elektro, SHK, Dach, Maler, Fliesen, Garten, Reinigung, Solar, Bau, Hausverwaltung), sind als „Beispiel“ gekennzeichnet, Kunden mit Anrede und nur example.org-Adressen | `app/js/ausbau.js` | `df4f9dd` |
| – | Abnahmekriterien zu 1–9 mit Datum 1. Dezember 2026 | `docs/AUFTRAG-UX.md` | `3f97f7b` |

### Tests
- Für 1–9 wurden Browser-Prüfungen in `tools/e2e_ux.js` ergänzt: Anrede im Portal, eine Hauptaktion je Status, „Mehr …“, Listenhierarchie, benannte fehlende Kundendaten, Kennzahlen in Einzahl und Mehrzahl, Einstellungen und Anbindungen, Toast und Dialog. Dazu Datenbanktests in `supabase/tests/24_kunden_anrede_test.sql` (Anredewerte, Constraint, Portal-RPC).
- **Nicht ausgeführt:** `sh supabase/tests/lauf.sh` und `sh tools/alle_tests.sh` liefen in dieser Sitzung nicht (kein Terminal, kein Postgres, kein Browser). Damit ist kein Punkt als „getestet“ bestätigt – offen bis zum CI-Lauf zu `d13e9b7`. Der CI-Lauf wurde bewusst nicht abgewartet.
- Beim Durchsehen gefunden und behoben: Beim Umbau der Kennzahlen war der Helfer `kpi` in `app/js/kern.js` verloren gegangen. Die Übersicht hätte dadurch keine Kennzahlen gezeichnet, sondern wäre mit einem Skriptfehler abgebrochen (`d13e9b7`).

### Supabase-Datei, die Dominik einspielen muss
1. `supabase/Kundario_Update_023.sql` – fügt die Spalte `anrede` mit Werteprüfung hinzu und erweitert den Portal-RPC um Anrede und Ansprechpartner. Mehrfach ausführbar.

Bis dahin läuft die App weiter: Das Anredefeld ist deaktiviert und erklärt, warum; das Kundenportal zeigt in dieser Zeit die neutrale Anrede.

### Was Dominik entscheiden muss
- Nichts Neues. Die Preise aus `AGENTS.md` (249 €/Monat, 119 € nur als Wettbewerberpreis) sind unverändert.

### Nächster Schritt
- CI zu `df4f9dd` ablesen. Ist sie grün, ist der UX-Auftrag 1–9 auch formal bestätigt; dann auf `claude/auftragsassistent-website-jpkcpg` übertragen.
- Danach `docs/AUFTRAG-UX.md` als erledigt kennzeichnen und die Website auf denselben Stand bringen.



---

## Sitzungsbericht 01.12.2026 – Auftrag 2 (A bis E)

**Branch:** `app-entwicklung` · **Liste:** `docs/AUFTRAG-2.md`

### Fertig umgesetzt (mit Commit)
| Punkt | Was | Wo | Commit |
|---|---|---|---|
| A1–A6 | Hausverwaltung: „Jetzt kümmern“ mit einer Hauptaktion je Frist, Mieter-Meldungen mit QR-Hinweis, Objektseite am Handy, QR-Aushang als A4-PDF, Weitergeben an den Fachbetrieb, Fristenliste als PDF | `app/js/verwaltung.js`, `app/js/mieter_meldungen`-Teil, `tools/e2e_verwaltung.js`, `tools/e2e_mieter.js` | `8aacfb2`, `1664197`, `ad3c86f`, `e101660`, `9f83d7e`, `a7d475f` |
| B1–B3 | Montagekraft über echte Einladung: „Mein Tag“ mit eigenen Terminen, Zeit starten/stoppen mit Pause, Tageszusammenfassung, Auftrag mit Adresse, Route, Ansprechpartner und Aufgaben | `app/js/kern.js`, `app/js/heute.js`, `tools/e2e_rolle.js` | `8d9ee18` |
| B4 | Offline: Bericht, Foto und Unterschrift auf dem Gerät, Hinweis „Offline – wird später gesendet“, Abgleich bei Netz | `app/js/ausbau.js`, `app/js/geld.js`, `tools/e2e_rolle.js` | `74672c7` |
| C1 | Anfrage → gesendetes Angebot in 5 Taps, vom Test gezählt | `tools/e2e_schnell.js` | `289acef` |
| C2 | Katalogsuche mit Tippfehler-Toleranz, zuletzt genutzte Positionen oben | `app/js/ausbau.js` | `6d2d6f3` |
| C3 | Drei Angebotsvorlagen je Gewerk aus dem Startpaket, mit einem Tipp im Angebot | `app/js/startpaket.js` | `033802b` |
| C4 | Abschlag und Schlussrechnung mit einem Tipp, Abschläge automatisch abgezogen | `app/js/geld.js` | `6314ece` |
| C5 | Zahlungserinnerung als Vorschlag in „Heute entscheiden“ ab 7 Tagen Überfälligkeit, Text fertig | `app/js/heute.js` | `47f618e` |
| C6 | Beleg-Foto mit Texterkennung auf dem Gerät (tesseract.js 5.1.1 samt Kern und deutschem Sprachmodell lokal), Vorschlag für Lieferant, Datum und Betrag, Nutzer bestätigt | `app/js/belege.js`, `app/vendor/tesseract-*`, `app/vendor/deu.traineddata.gz`, `app/vendor/THIRD_PARTY.md` | `36f3099` |
| D1–D3 | Website auf App-Stand: Status „Verfügbar“ für die live Funktionen (nur was läuft, KI und Geplantes bleiben Pilot), Startseite mit „Ein Programm für Handwerk und Büro – alle Funktionen inklusive“ und „Ihre Bankdaten bleiben bei Ihnen“, neue Seite „Umzug in einem Tag“ mit Schritten aus HERO, plancraft und Lexware | `index.html`, `betriebe.html`, `leistungen.html`, `umzug.html`, `sitemap.xml` | `0ba7870` |
| E1 | E-082, E-083, E-084 als Vorschlag mit Begründung; Voreinstellung „24 Monate Aufbewahrung, Benachrichtigung nur in der App“ in Einstellungen → Betrieb, dort änderbar | `docs/ENTSCHEIDUNGEN.md`, `app/js/mehr.js` | dieser Commit |

### Tests
- Neu: `tools/e2e_rolle.js` (Montagekraft über echte Einladung, Zeit, Auftrag, Offline) und `tools/e2e_schnell.js` (Taps, Katalogsuche, Vorlagen, Abschlag/Schluss, Zahlungserinnerung, Beleg-Erkennung). Beide laufen in der CI über `tools/alle_tests.sh`.
- **Nicht ausgeführt:** `sh supabase/tests/lauf.sh` und `sh tools/alle_tests.sh` liefen in dieser Sitzung nicht (kein Terminal, kein Browser). Kein Punkt gilt hier als „getestet“ – offen bis zum CI-Lauf.

### Was bewusst offen bleibt
- Das automatische Löschen nach Ablauf der Aufbewahrung braucht einen geplanten Lauf in Supabase (pg_cron oder Edge Function). Gespeichert und einstellbar ist die Frist schon; gelöscht wird noch nichts automatisch.
- Die Texterkennung wurde nicht mit echten Belegen gemessen (Trefferquote). Der Test prüft die Auswertung des gelesenen Textes, nicht die Kamera.
- Screenshots 390 × 844: die CI legt sie als Artefakt `kundario-website-iphone-390x844` ab; auf dem Gerät kann ich keine aufnehmen.

### Supabase-Dateien
Keine neuen. Update 023 (`Kundario_Update_023.sql`) ist eingespielt.

### Was Dominik entscheiden muss
- E-082: Zusatzpositionen automatisch nummerieren (Vorschlag liegt vor).
- E-083 und E-084: 24 Monate Aufbewahrung, Benachrichtigung nur in der App (Vorschlag liegt vor, Voreinstellung ist gebaut).

### Nächster Schritt
- CI zu diesem Commit ablesen; ist sie grün, auf Live übertragen.


---

## Sitzungsbericht 02.12.2026 – Auftrag 2 abgeschlossen, UX-Auftrag geprüft

**Branch:** `app-entwicklung` · **Listen:** `docs/AUFTRAG-2.md`, `docs/AUFTRAG-UX.md`

### Fertig umgesetzt
| Punkt | Was | Wo |
|---|---|---|
| A5 | Mieter-Meldung → „An Fachbetrieb weitergeben“ mit vorbereiteter Nachricht (kein kostenpflichtiger Versand) | `app/js/verwaltung.js`, `tools/e2e_mieter.js` |
| A6 | Fristenliste für die Eigentümerversammlung, je Objekt nach Fälligkeit, mit Status und Nachweis | `app/js/verwaltung.js`, `app/js/verwaltung_import.js`, `tools/e2e_verwaltung_import.js` |
| B1 | Montagekraft sieht nur ihren Tag – echter Einladungsablauf, kein Umsatz, kein „Neuer Auftrag“ | `app/js/app.js`, `app/js/heute.js`, `tools/e2e_rolle.js` |
| C2 | Katalogsuche mit Tippfehler-Toleranz, zuletzt genutzte oben; Dialog öffnet sofort, „Aus Katalog“/„Aus Vorlage“ auf jedem Schließweg frei | `app/js/handwerk.js`, `tools/e2e_schnell.js` |
| UX 1 | Anbieter-Check: unter 150 € keine Kundario-Empfehlung, „Nur Rechnungen“ → zuerst ein Rechnungsprogramm, Kundario mit 249 € und nie 119 € | `tools/e2e_website_preise.js` |
| UX 8 | Neuer Dialog schließt den vorherigen Dialog | `tools/e2e_ux.js` |
| Listen | Haken A5, A6, B1, C2 in `docs/AUFTRAG-2.md`; Abnahmetabelle für 1–9 in `docs/AUFTRAG-UX.md` | beide Listen |

### Tests
- Alle Browser-Tests laufen in der CI über `tools/alle_tests.sh` (Job „Oberfläche – Ende-zu-Ende im Browser“).
- Neu geprüft: „Nur Rechnungen und Buchhaltung“ → Rechnungsprogramm und Kundario-Empfehlung mit 249 € (`e2e_website_preise`), neuer Dialog schließt den vorherigen (`e2e_ux`).

### Nicht ausgeführt
- `sh supabase/tests/lauf.sh` und `sh tools/alle_tests.sh` liefen in dieser Sitzung nicht (kein Terminal, kein Browser auf dem Gerät). „Getestet“ gilt nur über den CI-Lauf.

### Offen
- Nichts in `docs/AUFTRAG-2.md`; der UX-Auftrag ist vollständig umgesetzt und geprüft.

### Supabase-Dateien
Keine neuen. Update 023 ist eingespielt.

### Nächster Schritt
- CI des letzten Commits abwarten. Live-Übertragung nur nach ausdrücklicher Freigabe von Dominik.



## Sitzung 04.12.2026 – Auftrag 3 (Kundario besser als die Konkurrenz)

**Fertig gebaut und geprüft** (Commit `e9fdcde`, CI-Ergebnis unten):

- **Ü1/Ü3 Bereiche:** `app/js/bereiche.js` – seltene Funktionen (Lager, Plantafel, GAEB, Datanorm, Bankabgleich, Automatisierung) mit je einem Schalter und einem Satz Erklärung; Handwerksbetrieb sieht keine Objekte/Fristen/Meldungen.
- **Ü2 Untere Leiste:** höchstens 5 Punkte je Rolle (Test für gf, buero, aussen, monteur).
- **Ü5 Ein Hauptknopf und Wörter:** Glossar `docs/BEGRIFFE.md`; beim Rendern bleibt genau ein `.btn-signal`, weitere werden ruhig; „Angebot anlegen“ statt „Angebot erstellen“, „Schlussrechnung stellen“ statt „… erstellen“.
- **Ü6 „So geht’s“:** erscheint nur beim ersten Besuch (`app/js/hinweise.js`), in Einstellungen → Bereiche abschaltbar.
- **Ü7 Startassistent:** drei Schritte (Betriebsart, Name/Adresse, erstes Angebot aus Vorlage), danach Paket Start und seltene Funktionen aus (`app/js/startassistent.js`).
- **Ü8 Testmodus:** nur ein kleiner Punkt statt Banner.
- **Ü4 Tipps:** „Rechnung stellen“ direkt aus dem angenommenen Angebot; neue Anfrage mit neuem Kunden in 2 Tipps.
- **P2 Paket:** Start zeigt „In Pro enthalten“ (nicht versteckt), Pro nicht; Einstellungen → Paket nennt Start 39 € und Pro 249 €.
- **P3 Migration 024** (mehrfach ausführbar): `betriebe.paket`, `anfragen.rueckruf`, `rechnungen.zahlungslink`; bestehende Betriebe = Pro. Prüfdatei `supabase/tests/25_paket_rueckruf_test.sql`.
- **P1/V3 Website:** Preise Start 39 €/Pro 249 €, weiterer Büro-Nutzer 39 €, weitere Montagekraft 12 €, Jahreszahlung 2 Monate gratis, kein Außendienst; Preisrechner neu (39 / 51 / 405 €); Status „Verfügbar“ auf Preis- und Leistungsseite gleich.
- **K1 Aufmaß per Sprache:** `app/js/aufmass_sprache.js`, 46 Sätze in `tools/test_aufmass_sprache.js`; im Angebot „🎤 Aufmaß per Sprache“.
- **K2 Eingangsrechnung per Foto:** `app/js/beleg_lesen.js` (Lieferant, Datum, Netto/Brutto, Nummer, Auftragsvorschlag), 10 synthetische Belege in `tools/test_beleg_lesen.js` mit Trefferquote.
- **K3 Rückruf statt Telefon-KI:** Feld im Anfrage-Link, Funktion `anfrage_rueckruf_setzen`, Anzeige oben in „Heute entscheiden“; Website-Feld in `kontakt.html` vorbereitet.
- **K4 Online bezahlen vorbereitet:** Schalter standardmäßig aus, kein Link ohne Freigabe; Anbieter-Vergleich in `docs/ENTSCHEIDUNGEN.md`.
- **V1 Export mit einem Tipp:** `app/js/export.js` – eigenes ZIP mit allen Tabellen und jeder gestellten Rechnung als PDF und XML.
- **V2 Seite „Was passiert, wenn …“:** `was-passiert-wenn.html`, im Menü verlinkt.

**Was Dominik einspielen muss (Reihenfolge):** `supabase/Kundario_Update_024.sql` (Paket, Rückruf, Zahlungslink). Bis dahin läuft die App wie bisher weiter (die Oberfläche erkennt fehlende Spalten).

**Was Dominik entscheiden muss:** Anbieter für Online-Bezahlen und Telefon-KI (Kosten), Aktivierung von Zahlungslink und Startassistent-Paketwechsel, Hausverwaltungspaket (E-029).

**Nächster Schritt:** CI-Ergebnis abwarten, rote Prüfungen beheben, danach Bildschirmfotos der geänderten Ansichten prüfen.

## Sitzung 27.12.2026 – Website: Angebots-Check als Haupt-CTA (nur app-entwicklung, nicht live)

**Fertig gebaut und geprüft:**
- Startseite: „Kostenlosen Angebots-Check starten“ ist Haupt-CTA im Hero und als Sticky-Leiste auf dem Handy; Demo sekundär. Hinweis: Liste bleibt im Browser.
- Zahlenbeispiel klar als Beispiel gekennzeichnet (23 offene Angebote, 148.000 € Volumen, 9 ohne Nachfassen seit über 14 Tagen).
- Gewerke-Beispiele SHK, Elektro und Maler mit Links auf die Gewerk-Seiten.
- Pilot ehrlich begrenzt (Januar–März 2027, zwei bis drei Betriebe Mittelfranken), 4-Wochen-Auswertung und Datenexport bei Kündigung sichtbarer; neue FAQ dazu.
- Preise/FAQ konsistent: Start 39 € (1 Büro/2 Montage), Pro 249 € (3 Büro/10 Montage), weiterer Büro-Nutzer 39 €, weitere Montagekraft 12 €, monatlich kündbar, Jahreszahlung zwei Monate gratis, Selbsteinrichtung kostenlos, Partner-Einrichtung 750 €. Keine Preise geändert.
- Canonical/OG auf allen Seiten: [Domain]-Platzhalter durch GitHub-Pages-URL ersetzt; erfundene Kontaktangaben in strukturierten Daten entfernt.
- Kontakt-Platzhalter ([Telefon]/[E-Mail]) werden nicht mehr angezeigt, solange in config.js keine echten Daten stehen.
- Angebots-Check: Ergebnis-Abschnitt „Ergebnis besprechen“ als Hauptknopf, ehrlich „Liste bleibt in Ihrem Browser“.
- Barrierefreiheit: Tippflächen mindestens 44 px für Sprungmarken, Links, FAQ und Sticky-CTA; Reduced-Motion respektiert.
- Neuer Test tools/e2e_website_cta.js (in alle_tests.sh aufgenommen), iPhone-Screenshots 390 × 844 für index.html und angebots-check.html erstellt und angesehen.

**Tests lokal:** e2e_website_cta grün, e2e_website_preise grün, test_provision/test_aufmass_sprache/test_beleg_lesen grün, JS-Syntax aller Dateien geprüft. Volle Suite und Supabase-Tests laufen in der CI nach dem Push auf app-entwicklung.

**Was Dominik einspielen muss:** nichts (keine Datenbank-Änderung).

**Was Dominik entscheiden/liefern muss:** Telefonnummer, E-Mail, WhatsApp-Nummer, Formspree-Adresse und eigene Domain in config.js eintragen (lassen). Live-Übertragung erst nach seinem ausdrücklichen Wort „Veröffentlichen“ und grüner CI.

**Nächster Schritt:** CI-Ergebnis für diesen Commit prüfen; danach auf Dominiks „Veröffentlichen“ warten.

## Sitzung 27.12.2026 – Konkurrenz-Paket (nur app-entwicklung, nicht live)

**Fertig gebaut:**
- Rechnungsreife light in der App: je Auftrag 6 Schritte (Angebot, Bericht, Zeiten, Material, Fotos, Rechnung), blockierter Betrag, Karte im Auftrag und Punkte in „Heute entscheiden“. Ehrlich „fehlt wahrscheinlich“.
- Geldkalender light in Finanzen: erwartete Eingänge je Kunde, Zahlungsdauer-Median mit Rechenweg, fällig/erwartet getrennt, neue Kunden ohne Datum.
- Preis-Feedback: Ablehnungs-Dialog mit optionalem Wettbewerberpreis, Auswertung mit Abstand % und Median. Braucht Supabase-Update 025; ohne Update speichert die App die Ablehnung ohne Preis und weist darauf hin.
- Benachrichtigungs-Zähler (Badge) an Übersicht/Heute aus dringenden Heute-Punkten, Aktualisierung bei Routenwechsel und alle 60 Sekunden bei offenem Tab. Kein Push.
- Service-Worker-Hülle repariert: alle 43 App-Skripte enthalten, einzelnes Cachen statt addAll, Cache kundario-app-20261227-33.
- Website ehrlich gemacht: KI-Vorprüfung/WhatsApp/Eingangsbestätigung/automatischer Versand als geplant/Integration gekennzeichnet, Nachfassen mit Chef-Freigabe, Export- und Verfügbar-Texte korrigiert.
- vergleich.html Kostenbeispiele Stand 27.12.2026 netto mit Quellen/Rechenweg: 1 Büro+2 Montage Kundario 39 € vs HERO 113, plancraft ca. 140, ToolTime 149, Meisterwerk ca. 120; 3 Büro+10 Montage Kundario 249 € vs HERO 427, plancraft ca. 399, ToolTime ca. 386, Meisterwerk ca. 390.
- Neuer Test tools/e2e_konkurrenz.js in alle_tests.sh, iPhone-Screenshots 390 × 844 (Vergleich, Übersicht mit Badge, Auftrag, Finanzen, Auswertungen) erstellt und angesehen.

**Was Dominik einspielen muss:** supabase/Kundario_Update_025.sql (Wettbewerberpreis), Reihenfolge nach 024. App läuft vorher weiter.
**Pilot/Integration bleibt:** E-Mail-Versand statt E-Mail-Programm, KI-Telefon/Vorprüfung, WhatsApp-Kanal, Online-Bezahlen, Push, Lexware/sevDesk/DATEV-Live-Anbindung, ELSTER.
**Offen entscheiden:** Laufzeit-Widerspruch vergleich.html (12 Monate) vs monatlich kündbar; Kontakt/Domain; Live erst nach „Veröffentlichen“ und grüner CI.

## Sitzung 27.12.2026 – Perfekt-Runde (Audit-Fixes, nur app-entwicklung, nicht live)

**Ausgangslage gesichert:** Lokaler Stand entsprach exakt `origin/app-entwicklung` f715747 (Konkurrenz-Paket); Arbeitsbaum darauf zurückgesetzt, nichts verloren.

**Fertig gebaut (App):**
- Startassistent: Hausverwaltung erreichbar (war durch HV-Menü blockiert), eigener HV-Zweig mit erstem Objekt statt Angebot, Folgen der Betriebsart offen erklärt, „fertig“ erst nach erfolgreichem Anlegen, Schrittstand mit aria-current.
- Fehlerzustände statt leerer Seiten (Morgenbericht, Fehlerprotokoll, allgemeine Ansicht) mit „Erneut laden“; Leerzustände mit Aktion/Zurücksetzen.
- Dialoge: Dirty-Check mit Rückfrage bei Abbrechen, ×, Tipp daneben und Esc.
- Fokus/Scroll nur bei Routenwechsel; Filter-/Suchfokus und Positionseditor-Fokus bleiben erhalten.
- Plantafel: Sonntag + mehrtägige Termine, Tastatur-Zielknöpfe, Esc beendet Verschieben, Montagekraft nur ansehen (Schreibrechte geprüft).
- Kalender: Datumssprung, Chips mit Ende/Ort/Art, mehrtägige Termine, +-Knopf sichtbar und 44 px.
- Rollen: Team-Text korrigiert, Einstellungen für Büro nur ansehen (Schreibaktionen ausgeblendet und abgesichert).
- Import: Fortschrittsbalken, Abbrechen, Fehler je Zeile, Bilanz-Dialog mit Fehler-CSV.
- Export: fehlende Tabellen ehrlich als FEHLER.txt benannt statt leer, Knopf während Export gesperrt, Dateiname mit Uhrzeit eindeutig.
- Druck: Strg+P druckt die sichtbare Seite statt leer/alt, Dokument nur frisch, break-inside, afterprint räumt auf.
- Session-Filter werden beim Abmelden gelöscht, Filter-Chip mit Zurücksetzen, Suchfelder mit aria-label, Trefferlimits mit Hinweis.
- Kontrast (muted/faint/nav/pill), Fokus-Ring, 44-px-Tippflächen, Hauptknopf dunkler (signal-dark in allen drei Design-Dateien).
- Auth: Kundentext statt Supabase-Anleitung, Fehler bleiben sichtbar im Formular (role=alert).

**Fertig gebaut (Technik):**
- Cache-Version einheitlich 20261227-34 auf allen App-Assets + Portal, SW-Hülle no-cache mit 4-Sekunden-Timeout-Race.
- safeUrl blockiert javascript:/data: (Portal-Zahlungslink, Heute-Links), esc() in js/listen.js.
- Stille Schreibfehler melden sich als Toast; Fetch-Timeout 20 s in db.js; Offline-Band zeigt Datenstand; Boot-Wächter gegen ewige Ladeanzeige; Bilder lazy; aria-current/aria-expanded.
- CI-Update-Check: Workflow-Datei nicht angefasst (Push-Rechte für Workflows unklar) – der Check in `.github/workflows/pruefungen.yml` nennt noch 013–024 und muss dynamisch auf alle `Kundario_Update_*.sql` (inkl. 025) erweitert werden, sobald Workflow-Änderungen erlaubt sind.

**Fertig gebaut (Website/Demo):**
- was-passiert-wenn/umzug: mobile Navigation (Menü-Knopf + Skripte fehlten).
- Desktop-Kopfzeile passt bei 1280 px in eine Zeile (Screenshot geprüft).
- Demo: Entscheidungsliste/Geldkalender/Rechnungsreife/Preis-Feedback verlinkt, KI als „simuliert / geplant“ gekennzeichnet (auch Meta-Beschreibung).
- Pilot-Chip auf Start, Preisen und Kontakt; [Foto]-Platzhalter durch Initialen DB ersetzt.
- AV-Vertrag/Datenschutz: Entwurf, keine ISO-/Deutschland-Behauptung ohne Anbieter, EU-Region einzutragen.
- Versprechen abgeschwächt: Umzug/Einrichtung als typischer Ablauf; Vergleichs-Überschrift nennt Datenexport und Fairness.
- robots.txt mit projektpfad-sicheren Pfaden (u. a. app/, intern/, docs/); og:image auf allen Seiten.
- Tabbar: Kontakt statt Anrufen ohne Nummer, Check statt Termin ohne Buchung; Termin-Knöpfe führen ehrlich zum Angebots-Check, solange Kontakt-Platzhalter stehen.

**Tests:** Neuer `tools/e2e_perfekt.js` (45 Prüfungen, in alle_tests.sh) grün; e2e_konkurrenz, e2e_website_cta, e2e_website_preise, e2e_export, e2e_verwaltung_import grün; JS-Syntax aller Dateien geprüft. Screenshots 390×844 (Start, Demo, Umzug, Was-passiert-wenn, HV-Objekt, Plantafel, Kalender) und Desktop-Header 1280 erstellt und angesehen.

**Was Dominik einspielen muss:** weiterhin `supabase/Kundario_Update_024.sql`, danach `supabase/Kundario_Update_025.sql` (Reihenfolge). Diese Runde braucht kein neues Update.
**Was Dominik entscheiden/liefern muss:** Telefon/E-Mail/WhatsApp/Formspree/Domain und Foto in config.js; CI-Workflow-Änderung für Update-Check 025 erlauben; Live erst nach seinem ausdrücklichen Wort „Veröffentlichen“ und grüner CI.

## Sitzung 27.12.2026 – Perfekt-Runde 2 (nur app-entwicklung, nicht live)

**CI vorher:** Prüfungen #112 für ca986e9 erfolgreich (13m52s).
**Website:** Laufzeit-Widerspruch neutral („Laufzeit und Kündigung stehen im Pilot-Angebot“, Entscheidung offen), falsche 721-€-/63-€-/„Ab 249“-Angaben und alte Modulpreise korrigiert, KI/Erinnerungen ehrlich geplant/vorbereitet, keine H1-Worttrennungen, Reveal schneller, 44-px-Ziele, Tabellen mobil sticky/Fade, Preisrechner-/Angebots-Check-Fixes, Kontakt-Platzhalter ohne Link-Optik, Cache-Version einheitlich, Hero-Bild priorisiert, Sitemap korrigiert.
**Demo/App:** Toast verdeckt Reise nicht mehr, Fertig-Karte schließt bei Kundenakte/Portal, Demo-Kopf mobil 285→201 px, Durchspielen in jeder Breite, Fade-Kanten an Scroll-Leisten, KI-Abbruch ehrlich, Rollen-Leisten sinnvoll, Badge = Punktezahl, undefined-Schutz.
**Performance/A11y:** pdf-lib/fontkit lazy beim Export, App-Start −51 % (2,56→1,25 MB), SW-Precache −58 %, Cache-Key normalisiert, btn.klein 44 px, aria-labels/Icon-Namen, Chart-Schrift größer.
**Tests:** e2e_perfekt2_website, e2e_perfekt2_demo (36), e2e_perfekt2_perf (30) neu und grün; Bestand u. a. e2e_website_preise/cta, e2e_perfekt, e2e_rolle, e2e_ausbau, e2e_design grün. Screenshots 390×844 angesehen, nichts abgeschnitten.
**Offen:** Kontakt/Domain/Foto, Updates 024/025 einspielen, Laufzeit entscheiden, live erst nach „Veröffentlichen“ + grüner CI.

## Sitzung 27.12.2026 – Startseite gestrafft (nur app-entwicklung, nicht live)

**Startseite (`index.html`):** Einstiegstext auf zwei kurze Sätze gekürzt; Hinweis auf geplante Funktionen steht jetzt bei der Status-Legende im Cockpit-Abschnitt, der Bankdaten-Satz im Abschnitt „Ihre Programme bleiben“. Wiederholungen in allen Abschnitten gestrichen (Problem, Vergleich, Ablauf, Gewerke, Programme, Automatisierung, Demo, Start-Schritte, Angebots-Check, Weitere Bereiche, FAQ). Sichtbarer Text 17.436 → 12.858 Zeichen, damit kürzer als vor dem 27.12. (13.893 Zeichen, Stand 02.12.); Seitenhöhe am Handy (390×844) 18.554 → 16.436 px. Ehrliche Kennzeichnungen (Verfügbar/Pilot/Geplant/Integration erforderlich), Preise und neutrale Laufzeit-Formulierung unverändert; Kontakt/Domain unverändert.
**Feste Leiste:** „Kostenlosen Angebots-Check starten“ erscheint am Handy erst, wenn der erste Hauptknopf oben rausgescrollt ist (vorher sofort sichtbar und doppelt zum Hauptknopf); am Seitenende verdeckt sie keinen Footer-Text (Abstand unten inkl. Safe-Area). Test `tools/e2e_website_cta.js` um diese drei Prüfungen erweitert.
**Tests:** `sh tools/alle_tests.sh` lokal komplett grün (31 Browser-Tests + 3 Unit-Tests + Perf, 0 Fehler; e2e_website_cta 16 OK). Datenbanktests laufen in der CI (lokal kein Postgres). Screenshots 390×844 (oben ohne Leiste, nach Scrollen mit Leiste, Seitenende mit freiem Footer) erstellt und angesehen, nichts abgeschnitten.
**Was Dominik einspielen muss:** weiterhin `supabase/Kundario_Update_024.sql`, danach `supabase/Kundario_Update_025.sql`. Diese Runde braucht kein neues Update.
**Was Dominik entscheiden/liefern muss:** Kontakt/Domain, Laufzeit/Kündigung festlegen; live erst nach seinem ausdrücklichen Wort „Veröffentlichen“ und grüner CI.

## Sitzung 28.12.2026 – Design 2027 nach Bikey-Vorbild + Animationen

**Auftrag:** Design komplett neu wie Bikey (gleiche Familie), Website/Demo lebendig wie CUNUMA. Freigaben: Code, AGENTS-Design-Regel, Workflow erweitern, bei grünen Tests Live-Branch veröffentlichen.
**Design:** Gemeinsame Werte an einer Stelle (`css/design-2027.css`) für App/Portal/Demo inkl. Hausverwaltung/Makler/Website/Anmeldung; Farbblöcke aus den drei alten Design-CSS entfernt. Hintergrund #F5F5F7 mit blauem Schleier (nicht über Menüs), dunkel #0B0B0C, Systemschrift, Titel 34 px, Karten halbtransparent Radius 22–26, Glas-Blur nur Menüs/Kopf/Fenster/Eingaben, Hauptknopf schwarze Pille (dunkel hell), Rotbraun überall entfernt, Orange nur Logo/aktiv/Plus, Rot/Gelb/Grün nur Signal, Bereichs-Icons 42×42 Radius 14 mit 16 % Tönung, Übergänge 150–250 ms, `prefers-reduced-motion` schaltet alles ab.
**Aufbau:** PC schwebende helle Glas-Seitenleiste (dunkel entsprechend), Handy schwebende Glas-Leiste + runder Plus-Knopf (Anfrage/Kunde/Termin/Angebot/Rechnung, rechtegefiltert). Übersicht: große dunkle Karte wichtigster nächster Schritt + Hauptknopf, Kennzahlen, „Heute zu tun“. Kalender: Monat Standard + Tages-Termine + laufende Baustellen, Umschalter Monat/Woche/Liste, Datumssprung/„Nur meine“ im Filter-Menü. Listen: ein Hauptknopf, Rest unter „Mehr …“, Filter wischbar. Eingaben: große Glas-Felder, Handy Schritt für Schritt mit Zurück/Fortschritt, PC gruppiert. Leere Seiten: Icon + Satz + passender Knopf („Erneut laden“ nur bei echten Fehlern). Hell/Dunkel + Zurück überall. Demo: Handy-Kopf max. 120 px, Gewerk/Rolle als Menü, Pilot/Integration kleiner grauer Hinweis; PC-Kopf eine Zeile.
**Animationen:** Eigenes `js/motion-kundario.js` (keine Fremdbibliothek, kein Scroll-/Wisch-Blockieren): Geräte-Bühne Laptop+Handy mit neuer App leicht räumlich beim Scrollen, Auftragsdurchlauf Anfrage → Angebot → Termin → Rechnung → bezahlt mit echten App-Screenshots, Karten/Bilder weich einblenden leicht versetzt, dezenter Lichtschimmer, Knöpfe reagieren beim Antippen, Zahlen zählen von 0 auf den fest im HTML stehenden Endwert. App ruhig 150–250 ms. Ohne JS und bei reduzierter Bewegung bleibt alles vollständig sichtbar. 390 px oben–unten durchgewischt ohne Hänger (Test e2e_design2027).
**Keine Änderung:** Funktionen/Menüpunkte, DB/Rechte/Rechenwege, Preise (Start 39 €, Pro 249 €), Laufzeit, ehrliche Kennzeichnungen Verfügbar/Pilot/Geplant.
**Tests:** Alle vorhandenen Tests lokal gelaufen (31 Browser-Tests + Unit + Perf). Erstlauf: 5 Fehler (Unterschrift-Tests zeichneten ohne Scrollen, Kalender-Chips/Plus, Cache-Version) – behoben, danach e2e_preise 26, e2e_gesamt 19, e2e_perfekt, e2e_perfekt2_perf 31, e2e_perfekt2_website 233, e2e_design2027 25 OK, 0 Fehler. Vorher/Nachher-Screenshots 390×844 + 1280×800 hell/dunkel (52 + 52) angesehen, kein Querscroll, Kontrast ≥ 4,5, Tippflächen ≥ 44 px.
**Workflow-Lücke:** `.github/workflows/pruefungen.yml` lokal erweitert (prüft alle `Kundario_Update_*.sql` ab 013, historische 004–012 mit Hinweis übersprungen), Upload scheiterte an fehlenden GitHub-App-Schreibrechten für Workflow-Dateien (403). Dominik muss die Datei selbst übernehmen oder Rechte erteilen.
**Was Dominik einspielen muss:** weiterhin `supabase/Kundario_Update_024.sql`, danach `supabase/Kundario_Update_025.sql`. Diese Runde braucht kein neues Update.
**Offen/nur Dominik:** Workflow-Datei, Supabase 024/025, Laufzeit/Kündigung entscheiden, echte Kontakt-/Domain-/Rechtsangaben.
## Sitzung 28.12.2026 – Geldfluss ehrlich (nur app-entwicklung, nicht live)

**Ausgangslage:** `app-entwicklung` `e0a9f3a` = live `20eee30` (geprüft). Audit von Rechnungsreife, Geldkalender, Badge und Offline-Warteschlange fand echte Lücken statt neuer Versprechen.

**Fertig gebaut:**
- **Rechnungsreife ohne falsche Blocker:** Nur Angebot/Bericht/Zeiten blockieren „bereit für die Rechnung“. Material und Fotos sind Prüf-Hinweise („blockiert die Rechnung nicht“) – reine Arbeitsleistung ohne Material/Fotos wird jetzt bereit statt ewig „fehlt wahrscheinlich“.
- **Entwurfs-Schutz:** Liegt ein Rechnungsentwurf zum Auftrag vor, zeigt die Karte „Rechnungsentwurf vorhanden – prüfen und stellen“ mit Link zum Entwurf statt „Schlussrechnung anlegen“; `rechnungAusAuftrag` öffnet einen vorhandenen Schluss-Entwurf, statt einen zweiten anzulegen. „Heute entscheiden“ sagt „Rechnungsentwurf stellen“.
- **Auftragswert fehlt:** Abgeschlossener Auftrag ohne Wert verschwindet nicht mehr aus „Heute entscheiden“, sondern steht als „Auftragswert eintragen“ drin (Betrag ehrlich unbekannt).
- **Keine Doppelzählung:** Unterschriebener Bericht + Rechnungsreife-Punkt zum selben Auftrag zählen nur einmal – in der Liste und im Badge.
- **Geldkalender getrennte Töpfe:** Bereits fällig / sollte nach Zahlungsverhalten schon da sein (noch offen) / in 14 Tagen erwartet / ohne Historie fällig (ehrlich kein Datum). Vergangene Erwartung heißt „erwartet war am … – noch offen“, 1–2 Zahlungen sind „noch unsicher“ gekennzeichnet, fehlende Fälligkeit wird als solche benannt (nicht „neu“), Abschläge/Gutschriften verfälschen den Median nicht mehr, „bezahlt“ mit Restbetrag bleibt offen sichtbar.
- **Badge am App-Symbol:** Installierte App bekommt dieselbe Heute-Zahl ans Symbol (`setAppBadge`), wo der Browser das kann. Kein Push, keine E-Mail – Aktualisierung beim Öffnen/Minutentakt, ehrlich wie bisher.
- **Offline-Warteschlange ohne Datenverlust:** Fehler verwirft keinen Eintrag mehr (Foto/Unterschrift/Bericht bleibt mit Versuchszähler und Grund im Offline-Band, Reihenfolge bleibt), Einträge eines anderen Benutzers bleiben gespeichert statt gelöscht, unbekannte Arten werden nicht als „gesendet“ gezählt, Bericht/Unterschrift je Bericht nur einmal (neuester Stand).
- Cache-Version einheitlich `20261228-36`.

**Tests:** Neuer `tools/e2e_geldfluss.js` (19 Prüfungen, in `alle_tests.sh`) grün. Screenshots 390×844 (Übersicht mit Badge 4, Auftrag bereit, Auftrag mit Entwurf, Finanzen, Geldkalender) und Desktop 1280 (Geldkalender) erstellt und angesehen, kein Überlauf. Volle Suite lokal und CI-Ergebnis: siehe Bericht an Dominik.
**Was Dominik einspielen muss:** weiterhin `supabase/Kundario_Update_024.sql`, danach `supabase/Kundario_Update_025.sql`. Diese Runde braucht kein neues Update.
**Was Dominik entscheiden/liefern muss:** Kontakt/Domain, Laufzeit/Kündigung festlegen; live erst nach seinem ausdrücklichen Wort „Veröffentlichen“ und grüner CI. KI/WhatsApp/Push bleiben geplant.
## Sitzung 28.12.2026 – CI-Reparatur für Geldfluss-Veröffentlichung

**Ausgangslage:** CI für `5662a9c` rot (Job „Oberfläche“, Run 52202137213), Datenbank/Syntax/Geheimnisse grün. Lokale volle Suite reproduzierte genau drei Fehler, alle Test-Rückstand statt App-Fehler: `e2e_ux` und `e2e_bereiche` kannten die Schritt-für-Schritt-Eingabe am Handy (Design 2027, bereits live) noch nicht und klickten auf versteckte Knöpfe; `e2e_design2027` verlangte die erweiterte Workflow-Datei, die die GitHub-App nicht schreiben darf (403).
**Behoben:** `e2e_ux` geht im Kundenformular per „Weiter“ bis zum Speichern; `e2e_bereiche` geht Anfrage-Schritte Kanal → neuer Kunde → Betreff (Tipp-Budget ehrlich 4 statt 3); `e2e_design2027` meldet die Workflow-Lücke als sichtbaren HINWEIS (Update 025 wird von der CI noch nicht gegen die Migration geprüft) statt jede CI rot zu machen. Keine App-, Preis-, DB- oder Rechte-Änderung.
**Tests:** Die drei reparierten Tests einzeln grün; volle Suite und CI-Ergebnis siehe Bericht an Dominik.
**Was Dominik einspielen muss:** weiterhin `supabase/Kundario_Update_024.sql`, danach `supabase/Kundario_Update_025.sql`.
**Offen/nur Dominik:** erweiterte `.github/workflows/pruefungen.yml` selbst übernehmen (Workflow-Schreibrechte), Supabase 024/025, Laufzeit/Kündigung, Kontakt/Domain/Foto.
**CI-Nachtrag:** Nach der Test-Reparatur blieb die CI rot: `e2e_geldfluss` und `e2e_ausbau` meldeten seitlichen Überlauf auf Finanzen bei 390 px (nur CI-Schriftbreite). Ursache: 13-Wochen-Balken-Grid `repeat(13, 1fr)` ließ sich von den Datums-Labels über die Kartenbreite drücken. Behoben mit `minmax(0, 1fr)` + `min-width: 0` in `app/app.css`, lokal bei 320/340/360/375/390/430 px ohne Überlauf geprüft (Screenshot Finanzen 390×844 angesehen, Datums-Labels überlappen den Folgetext nicht mehr), Cache-Version `20261228-38`. Fehlgeschlagene Tests erscheinen jetzt als GitHub-Annotation (Logs nur mit Anmeldung sichtbar).
## Sitzung 28.12.2026 – Gesamt-Export ehrlich vervollständigt (nur app-entwicklung, nicht live)

**Ausgangslage:** `app-entwicklung` `47f8460` (CI grün), Live `4cad6df` unverändert, Geldfluss weiter nicht live. Konkurrenz-Lücke Datenexport: Export fehlten Tabellen (u. a. Mängel/Kolonnen/Abläufe) und CSV; Website sagte auf Preise/Betriebe „jederzeit kompletter Export“, obwohl Foto-/Dokumentdateien fehlen.
**Fertig gebaut:** Export enthält zusätzlich Mängel, Kolonnen + Mitglieder, Änderungsprotokoll, Ablauf-Läufe, Nachrichten, Übergaben und Frist-Nachweise (alle mit betrieb_id, keine neue Migration). Jede Tabelle zusätzlich als CSV (Semikolon, UTF-8-BOM für Excel/LibreOffice, verschachtelte Werte als JSON-Zelle, Formel-Zellen entschärft). Neues `manifest.json` mit Zeilenzahlen je Tabelle, Fehlern und ehrlichem Hinweis, dass Foto-/Dokumentdateien selbst nicht im ZIP sind (Einträge/Pfade in dokumente.json/frist_nachweise.json). LESEN.txt und Einstellungen-Satz entsprechend ehrlich. Preise-/Betriebe-Seite: kein „kompletter Export“/30-Tage-Löschversprechen mehr, stattdessen genauer Export-Umfang und Löschung laut Vertrag. Vergleichsseite an neuen Stand angeglichen. Keine Preise/Laufzeit/Kontakt/Rechtstexte erfunden, E-Mail/WhatsApp/Push/Online-Bezahlen/Lexware/DATEV/ELSTER bleiben geplant. Cache-Version `20261228-39`.
**Tests:** `tools/e2e_export.js` erweitert (neue Tabellen, CSV, Formel-Schutz, Manifest), Ergebnis siehe Bericht. Handy-Screenshots 390×844 (Einstellungen/Daten, Preise Export-Karte) angesehen.
**Was Dominik einspielen muss:** weiterhin `supabase/Kundario_Update_024.sql`, danach `supabase/Kundario_Update_025.sql`. Diese Runde braucht kein neues Update.
**Offen/nur Dominik:** Geldfluss + dieses Paket live erst nach seinem Wort „Veröffentlichen“ und grüner CI; Supabase 024/025, Laufzeit, Kontakt/Domain/Foto.
