#!/bin/sh
# Alle Oberflächen-Tests nacheinander; startet bei Bedarf den Server auf Port 8765.
cd "$(dirname "$0")/.." || exit 1
curl -s -o /dev/null http://localhost:8765/app/ || { python3 -m http.server 8765 >/dev/null 2>&1 & sleep 1; }
fehler=0
details=""
for t in e2e_app e2e_ausbau e2e_baustellenchat e2e_handwerk e2e_profi e2e_bauteile e2e_vorort e2e_verwaltung e2e_mieter e2e_verwaltung_import e2e_preise e2e_anfragelink e2e_uebergabe e2e_gesamt e2e_eingang e2e_sprache e2e_partner e2e_design e2e_design2027 e2e_geldfluss e2e_website_preise e2e_website_cta e2e_rolle e2e_schnell e2e_ux e2e_bereiche e2e_aufmass_sprache e2e_export e2e_rueckruf e2e_konkurrenz e2e_perfekt e2e_perfekt2_website e2e_perfekt2_demo; do
  # Jeder Browser-Test hat eine Frist: ein hängender Test darf den Lauf nicht blockieren.
  aus=$(timeout 240 node tools/$t.js 2>&1); code=$?
  if [ $code -eq 124 ]; then aus="$aus
FEHLER $t nach 240 Sekunden abgebrochen (Zeitüberschreitung)"; fi
  echo "$t: $(echo "$aus" | grep -c '^OK') OK, $(echo "$aus" | grep -c '^FEHLER') FEHLER"
  if [ $code -ne 0 ]; then
    block=$(printf '%s\n' "$aus" | tail -40)
    # In der CI sind Logs nur mit Anmeldung sichtbar; die Annotation nennt den
    # fehlgeschlagenen Test und die ersten Fehlerzeilen auch ohne Anmeldung.
    grund=$(printf '%s\n' "$aus" | grep -E '^FEHLER|TimeoutError|Error:' | head -3 | tr '\n' ' ' | cut -c1-300)
    echo "::error title=$t fehlgeschlagen (Code $code)::$grund"
    echo "Fehlerdetails aus $t:"
    printf '%s\n' "$block"
    details="${details}
--- $t ---
$block"
    fehler=1
  fi
done
node tools/test_provision.js >/dev/null 2>&1 && echo "test_provision: OK" || { echo "test_provision: FEHLER"; fehler=1; }
node tools/test_aufmass_sprache.js >/dev/null 2>&1 && echo "test_aufmass_sprache: OK" || { echo "test_aufmass_sprache: FEHLER"; fehler=1; }
node tools/test_beleg_lesen.js >/dev/null 2>&1 && echo "test_beleg_lesen: OK" || { echo "test_beleg_lesen: FEHLER"; fehler=1; }
aus=$(timeout 240 node tools/e2e_perfekt2_perf.js 2>&1); code=$?; echo "e2e_perfekt2_perf: $(echo "$aus" | grep -c '^OK') OK, $(echo "$aus" | grep -c '^FEHLER') FEHLER"; if [ $code -ne 0 ]; then printf '%s\n' "$aus" | tail -40; fehler=1; fi
if [ -n "$details" ]; then printf '\n=== Fehlerdetails der fehlgeschlagenen Browser-Tests (Wiederholung) ===\n%s\n' "$details"; fi
[ $fehler -eq 0 ] && echo "ALLE TESTS GRÜN" || echo "ES GIBT FEHLER"
exit $fehler
