# Bauauftrag 3 – Kundario besser als die Konkurrenz

Stand: 02.12.2026 · Zweig: `app-entwicklung` · Live erst nach Freigabe von Dominik

Ziel: Kundario wird übersichtlicher als plancraft, schneller im Alltag als HERO und ToolTime
und günstiger bei gleichem Umfang. Gemessen wird an festen Zahlen, nicht am Gefühl.

## Arbeitsregeln (gelten für den ganzen Auftrag)

1. Alle Punkte der Reihe nach abarbeiten, ohne Zwischenfragen.
2. Vor jedem Push `sh tools/alle_tests.sh` lokal ausführen (geht das Gerät nicht: Testlauf in der CI abwarten).
3. Nach jedem Push die CI selbst bis zum Ende abfragen. Bei Rot: alle Fehler aus dem Protokoll beheben, nicht nur den ersten.
4. Anhalten nur bei: Datenlöschung, nicht Rückgängigmachbarem, Kosten (kostenpflichtige Dienste, APIs, Abos), Live-Übertragung, Merge nach `main`.
5. Eigene Entscheidungen in `docs/ENTSCHEIDUNGEN.md` festhalten.
6. Am Ende genau eine Gesamtmeldung: Tabelle der Punkte (erledigt/offen), Commits, CI-Ergebnis aller vier Prüfungen zum letzten Commit, Screenshots 390 × 844 aller geänderten Ansichten, was nicht geprüft werden konnte.
7. Keine kostenpflichtigen Dienste einbauen oder einschalten. Alles, was Geld kostet, wird nur vorbereitet und bleibt ausgeschaltet.

---

## Teil 1 – Übersichtlicher als plancraft (Vorrang)

Grundsatz: Ein Betrieb sieht nur, was er nutzt. Alles andere ist ausgeblendet, nicht gelöscht.

| Nr. | Aufgabe | Abnahme (Test) |
|---|---|---|
| Ü1 | **Bereiche nach Betriebsart.** Handwerksbetrieb sieht keine Hausverwaltung, Hausverwaltung kein Lager/GAEB/Plantafel. Umschalten unter Einstellungen → „Bereiche“. | e2e: Handwerker hat keinen Menüpunkt „Objekte/Fristen/Meldungen“; Verwaltung keinen „Lager“. Umschalten zeigt sie sofort. |
| Ü2 | **Höchstens 5 Hauptpunkte** in der unteren Leiste je Rolle, Rest unter „Mehr“. | e2e für jede Rolle: genau ≤ 5 Einträge. |
| Ü3 | **Selten genutzte Funktionen aus.** Lager, Plantafel, GAEB, Datanorm, Bankabgleich, Automatisierung sind beim neuen Betrieb ausgeschaltet und werden mit einem Schalter (mit 1 Satz Erklärung) eingeschaltet. | e2e: neuer Betrieb sieht sie nicht; nach Einschalten sichtbar. |
| Ü4 | **Kernabläufe mit wenig Tipps.** Messen und als Test festschreiben: Anfrage → Angebot gesendet ≤ 6 Tipps; Angebot → Rechnung gestellt ≤ 4 Tipps; neuer Kunde ≤ 3 Tipps (Name + Speichern). | e2e zählt Klicks, Test schlägt fehl bei Überschreitung. |
| Ü5 | **Ein Hauptknopf pro Seite**, überall dieselben Wörter (Glossar in `docs/BEGRIFFE.md`: z. B. immer „Rechnung stellen“, nie „Rechnung erstellen/abschließen“). | e2e: je Ansicht genau ein `.btn-signal`; Wortliste-Prüfung über alle Seitentexte. |
| Ü6 | **„So geht’s“-Hinweise nur beim ersten Besuch** einer Seite, danach ausgeblendet (abschaltbar). | e2e: zweiter Besuch ohne Hinweis. |
| Ü7 | **Startassistent in 3 Schritten**: Betriebsart, Name/Adresse, erstes Angebot aus Vorlage. Danach ist der Betrieb einsatzbereit. | e2e: neuer Betrieb → 3 Schritte → Angebot im Entwurf vorhanden. |
| Ü8 | **Testmodus-Hinweis** nur als kleiner Punkt, nicht als Banner. | Screenshot. |

## Teil 2 – Was plancraft & HERO voraushaben, kostenlos nachbauen

| Nr. | Aufgabe | Abnahme (Test) |
|---|---|---|
| K1 | **Aufmaß per Sprache ins Angebot.** Spracherkennung des Geräts (Web Speech API, kostenlos, keine Server-KI). Eigener Parser für Baustellensprache: „Wand Küche drei zwanzig mal zwei fünfzig“ → 8,00 m²; „vier Steckdosen“ → 4 Stk.; „zwölf Meter Leitung“ → 12 m. Vorschlag aus dem Katalog, Bestätigen mit einem Tipp. Ohne Spracherkennung: gleiches Feld zum Tippen. | Unit-Tests für mindestens 40 Sätze (Zahlwörter, Komma, „mal“, m/m²/m³/Stk./h); e2e: Text → Positionen im Angebot. |
| K2 | **Eingangsrechnung per Foto.** Vorhandenes Belegauslesen auf dem Gerät erweitern: Lieferant, Datum, Netto/Brutto, Rechnungsnummer erkennen, Auftrag vorschlagen, als Kosten am Auftrag buchen (Nachkalkulation). | Tests mit 10 Beispielbelegen (synthetisch, ohne echte Daten); Trefferquote im Bericht nennen. |
| K3 | **Rückruf-Anfrage statt Telefon-KI** (kostenlos): Auf der Website und im Anfragelink „Rückruf gewünscht“ mit Zeitfenster; landet in „Heute entscheiden“. Telefon-KI nur als vorbereitete, ausgeschaltete Anbindung beschreiben (Kosten und Anbieter in `docs/ENTSCHEIDUNGEN.md`). | e2e: Rückrufwunsch erscheint in „Heute entscheiden“. |
| K4 | **Online bezahlen vorbereiten** (ausgeschaltet): Zahlungslink-Feld im Kundenportal, Anbieter-Vergleich (Gebühren) in `docs/ENTSCHEIDUNGEN.md`. Nicht aktivieren. | Schalter standardmäßig aus; Test, dass ohne Freigabe kein Link erscheint. |

## Teil 3 – Vertrauen

| Nr. | Aufgabe | Abnahme (Test) |
|---|---|---|
| V1 | **Alles exportieren mit einem Tipp**: Kunden, Angebote, Rechnungen (PDF + XRechnung), Aufträge, Zeiten als ZIP. Text dazu: „Ihre Daten gehören Ihnen – jederzeit mitnehmen.“ | e2e: Export enthält alle Tabellen; Rechnungen als PDF und XML. |
| V2 | **Seite „Was passiert, wenn …“** (Website): Ausfall des Anbieters, Datenexport, Kündigung, Serverstandort EU, Sicherungen. Nur belegbare Aussagen. | e2e Website: Seite erreichbar, im Menü verlinkt. |
| V3 | **Widerspruch beheben:** Preisseite sagt „Verfügbar: zurzeit noch kein Bereich“, Leistungsseite zeigt viele „Verfügbar“. Einheitlich machen (Pilot bis echte Betriebe es nutzen). | e2e: gleiche Status auf beiden Seiten. |

## Teil 4 – Preise (Website, Preisrechner, App)

| Paket | Preis | Inklusive | Funktionen |
|---|---|---|---|
| Start | 39 €/Monat | 1 Büro-Nutzer, 2 Montagekräfte | Anfrage → Angebot → Auftrag → Rechnung (E-Rechnung, GiroCode), Mahnung, Kunden, Termine, Zeiterfassung, Montage-App |
| Pro | 249 €/Monat | 3 Büro-Nutzer (Außendienst zählt als Büro), 10 Montagekräfte | Alle Funktionen inkl. Lager, Plantafel, GAEB/Datanorm, Bankabgleich, Automatisierung, Auswertungen, Hausverwaltung |

- Weiterer Büro-Nutzer 39 €, weitere Montagekraft 12 € (beide Pakete).
- Monatlich kündbar; bei Jahreszahlung 2 Monate gratis.
- Fristen-Service bleibt 5 € je Objekt/Monat, mindestens 10 Objekte.
- Einrichtung: selbst kostenlos, über Vertriebspartner 750 € einmalig (bleibt).
- Rolle „Außendienst 59 €“ entfällt.

| Nr. | Aufgabe | Abnahme (Test) |
|---|---|---|
| P1 | Preisseite, Preisrechner, Beispiele, Vergleichsseite auf das neue Modell. Vergleich mit HERO, plancraft, ToolTime, Das Programm mit Quelle und Datum je Preis. | `e2e_website_preise.js`: Start 39 €, Pro 249 €, Zusatzpreise, Rechner-Beispiele (Solo 39 €, 1 Büro + 3 Montage 51 €, 7 Büro + 10 Montage 405 €). |
| P2 | In der App: Paket am Betrieb; Start sperrt Pro-Funktionen sichtbar mit Hinweis „In Pro enthalten“ statt sie zu verstecken. | e2e: Start-Betrieb sieht Hinweis bei Lager; Pro-Betrieb nicht. |
| P3 | Datenbank-Migration für das Paket am Betrieb (mehrfach ausführbar, ohne Datenverlust, bestehende Betriebe = Pro). Nur vorbereiten – einspielen macht Dominik. | `supabase/tests` grün; Update-Datei `supabase/Kundario_Update_0xx.sql`. |

---

## Reihenfolge

Ü1–Ü8 → V3 → P1–P3 → K1 → V1 → K2 → K3 → V2 → K4

Nicht live übertragen, nicht nach `main` mergen.
