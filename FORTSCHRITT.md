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
