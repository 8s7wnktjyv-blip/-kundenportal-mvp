#!/bin/sh
# Kundario – Datenbanktests. Läuft lokal und im CI gleich.
#
# Aufruf aus dem Projektordner:   sh supabase/tests/lauf.sh
# Verbindung über die üblichen PG*-Variablen (PGHOST, PGPORT, PGUSER, PGPASSWORD).
#
# Ablauf: Testdatenbank neu anlegen, Supabase nachbilden, ALLE Migrationen
# (alphabetisch, also 001 bis zur jeweils höchsten), danach alle Migrationen ein
# zweites Mal (beweist, dass sie mehrfach ausführbar sind), dann alle Prüfungen.
set -eu

cd "$(dirname "$0")/.." || exit 1        # ab hier ist das Arbeitsverzeichnis: supabase/
PSQL=${PSQL:-psql}
ADMINDB=${KUNDARIO_ADMINDB:-postgres}
TESTDB=${KUNDARIO_TESTDB:-kundario_test}
ZWEIMAL=${MIGRATIONEN_ZWEIMAL:-1}

"$PSQL" -X -q -v ON_ERROR_STOP=1 -d "$ADMINDB" \
  -c "drop database if exists $TESTDB" -c "create database $TESTDB" >/dev/null
echo "== Testdatenbank $TESTDB neu angelegt"

laden() {
  aus=$("$PSQL" -X -q -v ON_ERROR_STOP=1 -d "$TESTDB" -f "$1" -o /dev/null 2>&1) || {
    echo "$aus"
    echo "FEHLER in $1"
    exit 1
  }
  # Bestandene Einzelprüfungen nicht auflisten, alles andere (Warnungen) schon.
  echo "$aus" | grep -v 'NOTICE:  OK' | grep -v '^$' || true
  printf '   ok   %s\n' "$1"
}

laden tests/00_supabase_nachbau.sql

echo "== Migrationen"
for f in migrations/*.sql; do laden "$f"; done

if [ "$ZWEIMAL" = "1" ]; then
  echo "== Migrationen ein zweites Mal (müssen fehlerfrei durchlaufen)"
  for f in migrations/*.sql; do laden "$f"; done
fi

echo "== Prüfungen"
for f in tests/[0-9][0-9]_*_test.sql; do laden "$f"; done

echo "FERTIG: alle Prüfungen bestanden."
