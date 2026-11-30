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
| 33 neue Prüfungen (Rechte, Grenzen, Protokoll, Zahlungen, Nummernkreis) | `supabase/tests/13_grundlagen_test.sql` |

### Getestet
- CI-Lauf nach diesem Paket: Ergebnis steht unten nach dem Push.
- Die 13 Prüfungen aus `13_grundlagen_test.sql` laufen bei **jedem** Push mit,
  zusammen mit den 12 bestehenden Prüfdateien.
- **Nicht** getestet: die Oberfläche (Playwright-Tests laufen noch nicht im CI).

### Offen / Risiko
- **Ändern** von Kundendaten durch Montagekräfte ist weiter erlaubt (E-053).
- **Playwright-Tests** (`tools/e2e_*.js`) laufen nicht im CI – sie brauchen einen
  Browser-Download. Kommt als eigenes Paket.
- Der **Modul-Registry in der App** (`K.module`) fehlt noch: die Datenbank kennt die
  Flags, die Oberfläche nutzt sie noch nicht (kommt in Paket 2).

### Was Dominik tun muss
- In Supabase **einmal** `supabase/Kundario_Update_013.sql` im SQL-Editor ausführen
  (kann gefahrlos wiederholt werden). Am iPhone möglich, am Computer bequemer.
- Danach in `app/` anmelden und prüfen, dass keine Fehlermeldung erscheint.
