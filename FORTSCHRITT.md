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
