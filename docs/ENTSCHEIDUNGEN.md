# Entscheidungen – Kundario

Hier steht jede wesentliche Entscheidung: **was**, **warum**, **welche Alternativen**, **wer freigegeben hat**.
Stand: 29. November 2026 · Einträge mit „umgesetzt“ sind erledigt, alle anderen sind Vorschläge.

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-001 | Backend bleibt **Supabase Cloud** | Code nutzt es bereits; Mandantentrennung über RLS gebaut und mit Tests hinterlegt; Auth und Dateispeicher enthalten; für eine Einzelperson wartbar | (B) Neon + eigene Anmeldung/API, (C) eigener Server bei Hetzner | **freigegeben** (Antwort 2: Free) |
| E-002 | **Free-Tarif** bis zum ersten echten Kunden; Pro (25 $/Monat) vorher | Free pausiert nach 1 Woche Inaktivität und hat keine Sicherungen – für Kundendaten ungeeignet | Team (599 $/Monat) erst bei mehreren Kunden | **Free freigegeben**, Upgrade offen (O2/O4 im Plan) |
| E-003 | **Kein ISO-27001-Satz** auf der Website | ISO/SOC 2 erst im Team-Tarif; Aussage wäre irreführend (UWG) | Aussage auf „Supabase, Region Frankfurt“ umstellen | **umgesetzt 28.11.2026** („Server in der EU“) |
| E-004 | Website beschreibt künftig **nur, was läuft**; jeder Bereich mit Stufe | Heute behauptet die Website „keine Datenbank, kein Login“, `app/` nutzt beides | Website unverändert lassen | Vorschlag (Paket 5) |
| E-005 | **Rechnungsnummer in der Datenbank**, Funktion `rechnung_stellen(id)`, atomar | Heute vergibt der Browser die Nummer; Abbruch erzeugt Lücken, jeder Mitarbeiter kann Nummern „verbrennen“ (GoBD) | Nummer weiter im Browser | Vorschlag (Paket 3) |
| E-006 | **Storno/Korrektur** mit `storno_von`/`korrektur_von` | Zusammenhang steht heute nur im Text | Textvermerk beibehalten | Vorschlag (Paket 3) |
| E-007 | **E-Rechnung mit Bibliothek** `e-invoice-eu` statt Eigenbau | Selbst gebautes UBL ist nicht gegen die offiziellen Regeln geprüft | Eigenbau; Python `factur-x`/`drafthorse` | Vorschlag (Paket 3) |
| E-008 | **KoSIT-Validator im CI** | Anerkanntes Prüfwerkzeug; heute steht im Hilfetext, dass nicht geprüft wurde | nur manuelle Prüfung | Vorschlag (Paket 3) |
| E-009 | **ZUGFeRD zuerst**, XRechnung als Export | Kunden können ZUGFeRD als normales PDF lesen; XRechnung bleibt für Behörden | XRechnung zuerst | **freigegeben** (Antwort 7) |
| E-010 | **Mieter ohne Konto**, Zugang über Token je Objekt/Meldung | Datensparsamkeit, kein Passwortaufwand; gleiches Muster wie Kundenportal | Mieter-Konto | Vorschlag (Paket 4) |
| E-011 | **Vergabe** (Hausverwaltung → Handwerker) über eigene Tabelle + View | Mandanten dürfen nie Mitglied beim anderen werden; Handwerker braucht keine Mieterkontaktdaten | Handwerker als Mitglied | Vorschlag (Paket 4) |
| E-012 | **Positionen** bleiben in Stufe 1 JSON, eigene Tabelle ab Stufe 2 | Umbau wäre Risiko ohne Nutzen; eingefrorenes Dokument bleibt maßgeblich | sofort normalisieren | Vorschlag |
| E-013 | **Hintergrundjobs** zuerst über GitHub Actions, später `pg_cron` | kostenlos, beherrschbar; kein bezahlter Scheduler im Pilot | `pg_cron`/`pg_net`, externer Scheduler | **freigegeben** (Antwort 8) |
| E-014 | **App hinter Cloudflare Pages** (Website kann bleiben) | Nur dort sind CSP/HSTS als Header möglich; `_headers` liegt im Repo | GitHub Pages (keine Header) | **freigegeben zum Planen** (Antwort 9), Umzug offen (O7) |
| E-015 | **`.gitignore` + `.env.example`** | Es gab keine `.gitignore`; eine künftige `.env` landete im Repo | – | **umgesetzt 28.11.2026** |
| E-016 | **Tests laufen im CI** mit Postgres | Ich kann hier nichts ausführen; ohne CI bleibt „getestet“ eine Behauptung | Tests nur von Hand | Vorschlag (Paket 0) |
| E-017 | Keine **kostenpflichtigen Dienste** ohne Freigabe | Auftragsregel | sofort SMTP-Anbieter | **freigegeben** (Antwort 2/6) |
| E-018 | ~~Preisvorschlag Solo 39 €~~ → ersetzt durch **E-020** | Businessplan-Preise sind fix; zwei Editionen statt vier Pakete | – | **überholt** (Antwort 4) |
| E-019 | **Fristservice** mit Vorlagen und Quellenangabe | Ich kann gesetzliche Fristen nicht verantworten | freie Eingabe ohne Vorlagen | Vorschlag (O5) |
| E-020 | **Zwei Editionen, eine Codebasis, eine Datenbank** – „Kundario Start“ und „Kundario Pro“, gesteuert über Feature-Flags | Kleinstbetriebe brauchen ein günstiges Werkzeug; Pro bleibt das Komplettpaket. Kein zweites Programm, das gepflegt werden müsste | zwei getrennte Apps (abgelehnt), vier Pakete nach Nutzerzahl (unübersichtlich) | **freigegeben** (Antwort 4) |
| E-021 | **Edition Start: 39 €/Monat**, 1 Nutzer, monatlich kündbar, keine Einrichtungsgebühr, Selbst-Einrichtung | Deutlich unter Pro (249 €) und unter HERO Select 69 € / plancraft ~48–60 €; Einzelkämpfer können keine 249 € tragen | 29 € (zu knapp), 49 € (Abstand zu plancraft zu klein) | **Vorschlag**, Freigabe offen (O4) |
| E-022 | **Funktionsgrenze:** Start enthält Kunden, Angebote, Aufträge, Termine, Fotos/Abnahme am Handy, E-Rechnung, Zahlungserinnerung, DATEV/Export. Nicht enthalten: KI, Nachfassen, Kundenportal, Plantafel, Montagekräfte, Automatisierungen, Anbindungen, Betreuung, HV, Fristen | Start darf kein „Pro light“ sein, sonst wechseln Pro-Kunden | mehr Funktionen in Start (Kannibalisierung) | **freigegeben** (Antwort 4) |
| E-023 | **Wechsel ohne Datenverlust:** Upgrade jederzeit; Rückwechsel lässt Daten lesbar, Pro-Funktionen schreibgeschützt, Montagekräfte deaktiviert (nicht gelöscht) | Datenhoheit und Vertrauen; niemand verliert Daten beim Ausprobieren | harte Sperre (abgelehnt) | **freigegeben** (Antwort 4) |
| E-024 | **Oberfläche:** gesperrte Pro-Funktionen dezent mit „In Pro enthalten“, kein Fenster, kein Sperrbildschirm | Nicht aufdringlich; der Kunde sieht, was es gibt, ohne bedrängt zu werden | Verkaufsfenster (abgelehnt) | **freigegeben** (Antwort 4) |
| E-025 | **Eine zentrale Editionen-Konfiguration** (`app/js/editionen.js`) + `betriebe.edition` + `hat_funktion()`; CI prüft, dass Code- und Datenbankliste übereinstimmen | Preise und Grenzen später ohne Umbau änderbar | Flags verstreut im Code (abgelehnt) | **freigegeben** (Antwort 4) |
| E-026 | **Start nicht veröffentlichen** (keine Website, kein Preisrechner), bis Dominik freigibt | Sortimentsentscheidung, Preishoheit | sofort veröffentlichen | **freigegeben** (Antwort 4) |
| E-027 | **Kostenrechnung Start:** ~4 € Technik + ~10 € Support je Kunde → ~25 € Marge (64 %); Break-even bei ~40 Min Support/Monat; Start nur mit Selbsteinrichtung und E-Mail-Support | Sonst frisst der Support die Marge | Telefonsupport auch für Start | Vorschlag (7.4) |
| E-028 | **Kannibalisierung begrenzen:** kein Pro-Merkmal in Start, kein Rückwechsel-Rabatt, monatliche Messung; über 5 % Wechsel wird Start neu geschnitten | 1 von 10 Pro-Kunden = −210 €/Monat | nichts tun und messen | Vorschlag (7.5) |
| E-029 | **Hausverwaltung:** eigenes Paket statt Pro + 2 Module | Sonst 507 €/Monat für eine kleine Verwaltung | Pro + 129 + 129 € | **offen** (O11) |
| E-030 | **`nurTestdaten`-Schalter** bis AVV bestätigt | Ohne AVV keine echten Kundendaten | Datenverarbeitung ohne AVV (unzulässig) | **freigegeben** (Antwort 3) |

## Offene Freigaben

- **O1** Businessplan-PDF (Umsatz/Kosten) für die Start-Rechnung.
- **O2** AVV im Supabase-Dashboard – nur Dominik.
- **O3** Datenbank-Stand prüfen (Konto in `/app/` anlegen).
- **O4** Edition Start (39 €, Funktionsgrenzen).
- **O11** Hausverwaltung: eigenes Paket oder Pro + Module.
- Ohne Freigabe wird **nichts** umgesetzt, umgezogen, veröffentlicht oder gebucht.


---

## Neue Entscheidungen vom 30.11.2026 (Auftrag „ersetzt HERO, plancraft und Lexware Office“)

Diese Einträge **ersetzen alle früheren Beschränkungen des Funktionsumfangs**. Preise bleiben aus dem Businessplan (E-018/E-021 bleiben gültig).

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-031 | **Ein Programm statt drei:** Kundario deckt Handwerk, Hausverwaltung **und** Buchhaltung/Steuer ab | HERO und plancraft haben keine Buchhaltung, Lexware Office keinen Handwerksbetrieb; die Lücke „alles in einem“ ist die Positionierung | weiter „nur Cockpit + Anbindung“ | **Vorschlag**, wartet auf O1 |
| E-032 | **Reihenfolge I → A → B → F → C → D → E → H → G** | Grundlagen zuerst, dann der Weg Anfrage→Rechnung, dann Ausführung, dann Alleinstellung, dann Finanzen | mit Buchhaltung beginnen (abgelehnt: Haftung ohne Handwerkskern) | Vorschlag |
| E-033 | **Launch-Umfang:** Stufe 1–3 vollständig, Stufe 4 teilweise; Buchhaltung Q3/Q4 2027, Lohn frühestens 2028 | 74–94 Arbeitstage sind bis April 2027 nicht seriös für Buchhaltung **und** Lohn | alles zum Launch versprechen (abgelehnt) | Vorschlag (O1) |
| E-034 | **Bankzugriff nur über zugelassenen PSD2-Anbieter** (finAPI bevorzugt), kein eigenes BaFin-Verfahren | KID ist registrierungspflichtig (§§ 10, 11, 34 ZAG); Anbieter-Lizenz ist belegte Praxis; finAPI-Preise öffentlich (60 € + 200–300 €/Monat) | eigenes BaFin-Verfahren (zu teuer, zu lang) | Vorschlag (O4) |
| E-035 | **ELSTER über ERiC**, Herstellerregistrierung durch Dominik, **keine Übermittlung vorher** | Registrierung + Hersteller-ID sind Voraussetzung; ERiC kostenlos, aber „kein Anspruch“ | Umsatzsteuer nur als Auswertung (Status heute) | Vorschlag (O3) |
| E-036 | **Lohn erst nach ITSG-Systemprüfung**; bis dahin Export an Steuerberater/Lohnbüro | Ohne Zertifikat dürfen keine Entgeltmeldungen gesendet werden (§ 22 DEÜV); Prüfung kostenfrei, aber lang (Pilotprüfung 9 Monate, Jahresprüfung) | Lohn selbst bauen ohne Zertifikat (unzulässig) | Vorschlag (O2) |
| E-037 | **ZUGFeRD zuerst, XRechnung zusätzlich**, Prüfung mit KoSIT im CI | Kunden lesen ZUGFeRD als PDF; Behörden brauchen XRechnung | nur XRechnung (abgelehnt, Dominik) | **freigegeben** (E-009) |
| E-038 | **Vollständiger Kontenrahmen SKR03/SKR04 mit Kostenstellen** | Lexware Office hat laut Hilfe-Center **keinen vollständigen Kontenrahmen und keine Kostenstellen** – echte Abgrenzung | schmaler Rahmen wie Lexware | Vorschlag |
| E-039 | **KI-Aktionen im ganzen Programm** („Schreib das Angebot für Müller nach dem Aufmaß“): Vorschlag → Vorschau → Freigabe → Protokoll | HERO Command und plancraft KI sind eng; Kundario kann programmweit handeln | nur KI-Vorprüfung der Anfragen | Vorschlag |
| E-040 | **Keine „GoBD-zertifiziert“-Behauptung**; stattdessen Verfahrensdokumentation und unveränderbares Protokoll | BMF erteilt keine Testate; „Zertifikate Dritter entfalten keine Bindungswirkung“ (Rz 179–181) | mit „GoBD-konform“ werben (zulässig, wenn belegt) | **freigegeben** (Folge aus S2) |
| E-041 | **Datenübernahme als eigenes Modul** („Umzug in einem Tag“): Kunden, Artikel, offene Posten aus HERO/plancraft/Lexware | Keiner der drei bietet einen Import aus den anderen; Wechselangst ist der häufigste Einwand | nur CSV-Import | Vorschlag |
| E-042 | **Preise bleiben unverändert** (Businessplan); der größere Umfang rechtfertigt keinen automatischen Aufschlag | Preishoheit liegt bei Dominik | Preis anheben | **offen** (O5) |

---

## Entscheidungen vom 30.11.2026 (Freigabe „bis 31.03.2027 bauen“)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-043 | **Umfang wird gebaut, so weit es technisch geht**; Reihenfolge bleibt I → A → B → F → C → D → E → H → G. Was nicht fertig wird, bleibt als „geplant“ gekennzeichnet. | Dominiks Auftrag: „Mach alles, was technisch geht“ – ohne Zusage, die ich nicht halten kann | alles bis April versprechen (abgelehnt) | **freigegeben** |
| E-044 | **Tests laufen bei jedem Push in GitHub Actions**: Postgres-Dienst + `supabase/tests/lauf.sh`, `node --check` für jede JavaScript-Datei, gitleaks über die Historie | Ohne CI bleibt „getestet“ eine Behauptung; ich kann auf dem Gerät nichts ausführen | Tests nur von Hand | **umgesetzt** |
| E-045 | **Migrationen werden bei jedem Testlauf zweimal ausgeführt** | Beweist die geforderte Mehrfach-Ausführbarkeit bei jedem Push, nicht nur einmalig | nur einmal, hoffen | **umgesetzt** |
| E-046 | **Supabase Storage wird im Test nachgebildet** (`storage.buckets`, `storage.objects`, `storage.foldername`) | `002_dateiablage.sql` war bisher nicht prüfbar; die Zugriffsregeln auf Dokumente sind sicherheitsrelevant | Migration 002 überspringen | **umgesetzt** |
| E-047 | **gitleaks-Ausnahmen nur für den öffentlichen Publishable-Key und die Projektkennung** | Der Browser-Schlüssel ist bauartbedingt öffentlich; ohne Ausnahme meldet der Scanner bei jedem Lauf falschen Alarm | Scanner ohne Ausnahmen (dauerhaft rot) | **umgesetzt** |

---

## Entscheidungen aus Modul I (Grundlagen), 30.11.2026

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-048 | **Funktions-Flags liegen in der Datenbank** (Tabelle `funktionen` + `hat_funktion(betrieb, funktion)`), nicht im Browser | Rechte dürfen nie im Browser vergeben werden; eine Liste gilt für App, Datenbank und Prüfung | Liste nur in `app/js/editionen.js` | **umgesetzt** (Migration 013) |
| E-049 | **Edition und Zusatzmodule ändert nur der Betreiber** (`edition_setzen`, Trigger `betrieb_edition_schutz`) | Vorher hätte jede Geschäftsführung sich selbst Pro freischalten können (Update-Recht auf `betriebe`) | Spaltenrechte (nicht verfügbar in Supabase) | **umgesetzt** |
| E-050 | **Änderungsprotokoll speichert nur die geänderten Felder**, ohne Unterschriften und Logos, **ohne Fremdschlüssel** auf `betriebe` | Datensparsamkeit und Größe; das Protokoll muss auch nach einer Löschung lesbar bleiben (GoBD Rz 151–155) | vollständige Kopien jeder Zeile | **umgesetzt** |
| E-051 | **Zahlung wird geprüft**: nie mehr als der Rechnungsbetrag, nie auf eine Rechnung eines anderen Betriebs | Offene Posten dürfen nicht negativ werden; Mandantentrennung auch beim Schreiben | Prüfung nur in der Oberfläche | **umgesetzt** |
| E-052 | **Nummernkreis je Art**: `AN`, `AU`, `RE` nur für Geschäftsführung/Büro/Außendienst, `RB` für alle Mitglieder | Montagekräfte brauchen Regiebericht-Nummern, dürfen aber keine Rechnungen nummerieren (GoBD) | Nummern ganz sperren (bricht Regieberichte) | **umgesetzt** |
| E-053 | **Kunden legt nur der Vertrieb an** (gf/buero/aussen); Lesen bleibt für alle Mitglieder, Ändern bleibt vorerst offen | Anlegen durch Montagekräfte war nicht vorgesehen. **Offener Punkt:** Ändern durch Montagekräfte ist weiter möglich – dafür fehlt eine fachliche Festlegung | auch Ändern sperren (Risiko: Montagekraft korrigiert Adresse vor Ort) | **umgesetzt**, Ändern offen |
| E-054 | **Keine neue Riesensammeldatei**: `Kundario_Update_013.sql` ist eine exakte Kopie der Migration, im CI auf Byte-Gleichheit geprüft | Zwei handgepflegte Fassungen driften zwangsläufig auseinander; die Prüfung schlägt sofort Alarm | Sammeldatei 004–013 (682 + 373 Zeilen doppelt pflegen) | **umgesetzt** |
| E-055 | **Verfahrensdokumentation als versionierter Entwurf** in der Datenbank, mit sichtbarer Markierung `[PRÜFEN: …]` | GoBD verlangt eine Verfahrensdokumentation; ich liefere den Entwurf, die fachliche Prüfung bleibt beim Steuerberater | Dokument nur als Datei im Repo | **umgesetzt**, Prüfung offen |
| E-056 | **Gesperrte Bereiche werden ausgeblendet**, nicht mit „In Pro enthalten“ markiert; wer die Adresse von Hand eingibt, bekommt eine verständliche Meldung mit dem Hinweis auf das Freischalten | Die Navigation ist eine einzige, lange Zeile – ein Umbau dort könnte alle Rollen treffen, und ich kann das Aussehen nicht prüfen. Die Markierung wird in Paket 2 nachgezogen | Marke sofort einbauen (Risiko für alle Rollen) | **umgesetzt**, Markierung offen (weicht von E-024 ab) |
| E-057 | **Die Oberfläche sperrt nur, was sie sicher weiß**: fehlt die Antwort von `meine_funktionen()`, wird nichts gesperrt | Die Datenbank bleibt maßgeblich; ein Fehler in der Abfrage darf keinen Pro-Kunden aussperren. Solange die Migrationen nicht eingespielt sind, verhält sich die App wie bisher | im Zweifel sperren (könnte Kunden aussperren) | **umgesetzt** |
| E-058 | **Hausverwaltung und Fristen werden nicht über die Editions-Flags gesperrt**, sondern bleiben an der Betriebsart (`gewerk = Hausverwaltung`) | Bestehende Verwaltungen haben `modul = '{}'`; eine Sperre über das Flag würde ihnen den Fristen-Bereich sofort nehmen. Die Modul-Abrechnung ist eine Vertragsfrage, keine technische | Flag sofort erzwingen (bricht bestehende Verwaltungen) | **umgesetzt** |

---

## Entscheidungen aus Modul F Teil 1 (Rechnungen), 30.11.2026

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-059 | **Die Rechnungsnummer vergibt ausschließlich die Datenbank** (`rechnung_stellen`); Entwürfe tragen `ENTWURF-…` und verbrauchen keine Nummer | Vorher zog der Browser die Nummer: ein Abbruch erzeugt eine Lücke, und jeder Mitarbeiter konnte Nummern „verbrennen“ (GoBD, § 14 UStG). Jetzt entsteht die Nummer erst mit dem erfolgreichen Festschreiben | Nummer weiter im Browser | **umgesetzt** (Migration 015) |
| E-060 | **`rechnung_stellen` prüft die Pflichtangaben mit**: Anschrift von Betrieb und Kunde, Steuernummer/USt-IdNr., Leistungszeitraum, Betrag, Positionen | § 14 UStG verlangt diese Angaben; eine unvollständige Rechnung ist ein Steuerrisiko. Die Prüfung gehörte bisher nur in die Oberfläche und ließ sich umgehen | Prüfung nur im Browser | **umgesetzt** |
| E-061 | **Storno in einem Schritt** (`rechnung_stornieren`): Gutschrift mit eigener Nummer, negierten Beträgen, Verweis `storno_von`; die Ursprungsrechnung wird nur als `storniert` gekennzeichnet | Vorher legte der Browser eine Gutschrift an und ändern den Status in zwei Schritten – bei Abbruch entstand eine halbe Stornierung. Ein **Unique-Index** stellt sicher, dass eine Rechnung nur einmal storniert wird | weiter zwei Schritte im Browser | **umgesetzt** |
| E-062 | **Korrekturrechnung als Entwurfskopie** (`rechnung_korrektur_anlegen`) mit Verweis `korrektur_von`; die Nummer kommt erst beim Stellen | Ein Nachtrag zur Rechnung ist der übliche Weg; der Entwurf lässt sich prüfen, bevor er eine Nummer bekommt | Rechnung direkt nach Versand änderbar (unzulässig) | **umgesetzt** |
| E-063 | **Jede Server-Funktion bekommt eine Entsprechung im Testmodus** (`app/js/db.js`), sonst schlägt die Demo fehl | Die Demo läuft ohne Server; ohne Entsprechung bricht sie mit „Unbekannte Funktion“. Die Browser-Tests im CI würden das sofort melden | Testmodus auf alte Funktionen beschränken | **umgesetzt** (Regel in `docs/PLAN-GESAMT.md`-Anhang unten) |
| E-064 | **Die Oberfläche wird jetzt bei jedem Push im Browser geprüft** (Playwright, 17 Testdateien, Chromium) | Bis dahin war jede Aussage über die Oberfläche eine Behauptung. Laufzeit rund 10 Minuten je Push, im öffentlichen Repository kostenlos | nur Syntaxprüfung | **umgesetzt** |

---

## Entscheidungen aus Modul D Teil 1 (Fristen-Service), 30.11.2026

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-065 | **Nachweise als eigene Tabelle** `frist_nachweise` (mehrere je Frist) statt eines Pfads in der Frist | Eine Prüfung hat oft mehrere Papiere (Prüfbericht, Rechnung, Foto). Der alte Einzelpfad wurde beim zweiten Upload überschrieben | weiter ein Pfad je Frist | **umgesetzt** (Migration 016) |
| E-066 | **Erledigen und Wiedervorlage in einer Funktion** `frist_erledigen`; die nächste Frist entsteht in derselben Transaktion | Vorher legte der Browser die Folgefrist an: bei Abbruch war die Frist erledigt, aber die nächste fehlte – der Kunde hätte sie nie gesehen | zwei getrennte Aufrufe | **umgesetzt** |
| E-067 | **Status und Erledigt-Datum können nicht widersprechen** (Trigger `frist_status_pruefen`) | „offen mit Erledigt-Datum“ hätte den Fristenlauf verfälscht und die Mahnlogik verwirrt | Prüfung nur in der Oberfläche | **umgesetzt** |
| E-068 | **Erinnerungen fragt die App als Liste ab** (`fristen_faellig`), kein Serverversand | Ohne E-Mail-Anbieter (nicht freigegeben) kann nichts verschickt werden; die Liste speist Morgenbericht und Glocke | Serverversand mit SMTP (kostenpflichtig, nicht freigegeben) | **umgesetzt**, Versand offen |
| E-069 | **Testdaten werden am Ende jedes Testlaufs wieder entfernt** | Spätere Prüfdateien erwarten eine bestimmte Ausgangslage; ein Test darf den nächsten nicht brechen | jeder Test legt eigenes Konto an (aufwendig) | **umgesetzt** |

---

## Entscheidungen aus Modul E Teil 1 (Lager), 30.11.2026

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-070 | **Der Bestand ist die Summe der Bewegungen**, nicht eine gepflegte Zahl. Die App bucht Zu- und Abgänge über `lager_buchen` | Eine gepflegte Zahl kann sich vertippen und erklärt nichts. Mit Bewegungen ist jede Abweichung erklärbar („wo ist die Ware hin?“) – und der Bestand kann nicht still falsch werden | Bestand weiter als Feld führen, Bewegungen nur als Protokoll | **umgesetzt** (Migration 017) |
| E-071 | **Bewegungen sind unveränderlich** (kein Ändern, kein Löschen) | Das ist die Voraussetzung dafür, dass die Summe stimmt. Korrekturen laufen als eigene Bewegung „Korrektur“ | Ändern erlauben (Summe wäre nicht mehr nachvollziehbar) | **umgesetzt** |
| E-072 | **Startbestand wird als Bewegung „Anfangsbestand“ übernommen**, nur wo noch keine Bewegung existiert | Bestehende Bestände dürfen nicht verschwinden; die Migration bleibt mehrfach ausführbar | Bestand auf 0 setzen (Datenverlust) | **umgesetzt** |

| E-073 | Datenübernahme akzeptiert CSV-Dateien aus HERO, plancraft und Lexware mit Spaltenzuordnung; offene, unbezahlte Rechnungen werden übernommen, Teilzahlungen und bezahlte Posten ausgelassen. | Im Repository liegen keine Original-Exporte der Anbieter vor. Der gemeinsame CSV-Weg ist lokal prüfbar, während Quellvorgänge und Beträge erhalten bleiben. | Direkte Anbieter-APIs oder native proprietäre Exportdateien | **teilweise umgesetzt**; Originaldateien der Anbieter und Zahlungsabgleich offen |
| E-074 | Anbieterprofile ordnen nur belegte CSV-Feldnamen zu; unbekannte Spalten werden nicht geraten. | Offizielle Hilfen dokumentieren variable HERO-Ansichten, keine festen plancraft-Kopfzeilen und kein CSV für plancraft-Artikel/OPOS oder Lexware-OPOS. | Unbelegte Spaltennamen fest verdrahten oder kostenpflichtige APIs | **offen**; öffentliche Formatlücken und Originaldateien müssen noch geprüft werden |
| E-075 | ZUGFeRD-Erstellung muss lokal im Browser laufen; keine Rechnung darf dafür an einen fremden Server gesendet werden. | Die App ist eine statische PWA ohne Bundler. | Externer Dienst oder eine ungeprüfte PDF/A-Eigenimplementierung | **teilweise umgesetzt**; pdf-lib/fontkit, Lizenzen und Offline-Auslieferungsweg festgelegt; Konformität noch durch CI zu prüfen |
| E-076 | Für ZUGFeRD wird die EN-16931-CII-Guideline-ID `urn:cen.eu:en16931:2017` verwendet; KoSIT prüft das allgemeine Szenario „EN16931 (CII)“. | Die spezielle XRechnung-ID bezeichnet ein anderes Profil und darf nicht mit der Factur-X-Guideline vertauscht werden. | XRechnung-ID `urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0` | **festgelegt** gemäß Auftrag; KoSIT-Lauf steht aus |
| E-077 | Die von KoSIT verwendete CII-Version D16B wird für den Export nur übernommen, wenn der erzeugte EN-16931-Datensatz damit besteht. | Factur-X 1.09.2 basiert auf D22B und beschreibt Rückwärtskompatibilität zu D16B; die tatsächliche Akzeptanz muss der CI-Lauf belegen. | D22B-Schema/-Regeln, falls die aktuelle KoSIT-Konfiguration die D16B-Ausgabe ablehnt | **offen**; CI-Prüfung erforderlich |
| E-078 | GiroCode folgt EPC069-12 v3.1 mit allen 12 Zeilen des EPC-SCT-Formats; der Verwendungszweck steht im Feld „unstructured remittance“, nicht in den vorangehenden optionalen Feldern. | Ein Feld zu wenig kann je nach Banking-App die Überweisungsdaten verschieben oder unvollständig machen. UTF-8, QR-Stufe M und höchstens Version 13 bleiben berücksichtigt. | Abweichende Kurzform mit ausgelassenem letzten Feld | **umgesetzt, automatisierte Prüfung ausstehend** |
| E-079 | Kontoauszüge werden lokal aus CSV oder CAMT.053 gelesen. Unbestätigte Umsätze werden nicht gespeichert; bestätigte Rechnungseingänge übernehmen Datum, Betrag sowie Name und Verwendungszweck. | Nur nötige Daten behalten; keine Bankanbindung und kein Speichern kompletter Auszüge. | Unzugeordnete Umsätze bis zu 90 Tage in einer neuen Tabelle für spätere manuelle Zuordnung vorhalten | **teilweise umgesetzt**; 90-Tage-Ablage offen, dafür wäre eine nicht freigegebene Supabase-Änderung nötig |
| E-080 | **EAN/GTIN-Barcode wird lokal mit ZXing im Browser gescannt**, nicht mit dem experimentellen `BarcodeDetector`; je Lagerartikel speichert Kundario eine EAN/GTIN (8, 12, 13 oder 14 Ziffern) und bucht den Wareneingang als unveränderliche Lagerbewegung. Unbekannte Codes werden nicht automatisch als Artikel angelegt. | ZXing wird lokal mit der PWA ausgeliefert; Kameraaufnahmen und Codes verlassen das Gerät nicht. Ein eindeutiger Index je Betrieb verhindert Mehrfachzuordnungen. | Native `BarcodeDetector`-API (Browserunterstützung lückenhaft); automatische Anlage unbekannter Artikel (Gefahr falscher Zuordnung) | **umgesetzt**; iPhone-Kameratest vor Ort noch offen |

Offizielle Quellen: [HERO Export](https://support.hero-software.de/hc/s/article/Welche-Backup--und-Export-Funktionen-gibt-es-in-HERO?language=de) sagt, dass nur sichtbare Spalten exportiert werden; [plancraft Kontakte](https://help.plancraft.com/de/articles/382746-kontakte-aus-plancraft-als-csv-exportieren-und-offnen) veröffentlicht keine Spaltenliste, und die Hilfe dokumentiert Artikel nur als CSV-Import sowie Rechnungen als PDF-ZIP/DATEV; [Lexware Kontakte](https://help.lexware.de/de-form/articles/548267-anleitung-zum-import-von-kontakten-kunden-und-lieferanten) veröffentlicht eine A–AF-Importvorlage, nicht die Exportkopfzeile, und [Lexware offene Posten](https://help.lexware.de/de-form/articles/864342-offene-posten-was-ist-die-opos-liste) beschreibt eine Druck-/PDF-Ansicht statt CSV.

Die Vorschau zeigt den Unterschied je Anbieter. Teilbezahlte Rechnungen werden ausgelassen, weil dafür Zahlungshistorie und Saldo nicht übernommen werden. Echte Anbieter-Exportdateien fehlen weiterhin; Spalten, Zeichensatz, Trennzeichen und Betrags-/Datumsformate müssen mit anonymisierten Beispielen abgeglichen werden.




## Entscheidungen aus Punkt 6 (03.12.2026)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-081 | Das Wochenkonto zeigt erfasste Arbeits- und Fahrzeit gegenüber dem Wochenziel je Mitarbeiter. Urlaub, Krankheit, Feiertage, Ausgleich und Auszahlung werden nicht eingerechnet. | Eine verbindliche Lohn- oder Zeitkontoabrechnung braucht betriebliche Regeln und Abwesenheitsdaten, die Kundario noch nicht hat. | Automatisch abrechenbares Überstundenkonto mit Ausgleichs- und Auszahlungsvorgängen | **teilweise umgesetzt**; Verrechnung und Abrechnungsregeln offen |



## Entscheidungen aus Punkt 7 (03.12.2026)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-082 | Ein GAEB-Angebot darf nicht exportiert werden, wenn eine Position keine Ordnungszahl aus dem importierten LV hat. | Ein stilles Weglassen könnte dazu führen, dass das abgegebene Angebot unvollständig ist. | Zusatzpositionen automatisch als neue OZ anlegen oder manuell nummerierbar machen | **Vorschlag:** Zusatzpositionen außerhalb des LV bekommen automatisch die nächste freie Ordnungszahl (1.001, 1.002 …) und stehen im Export als „Zusatz“. Begründung: kein stilles Weglassen, kein manuelles Nummerieren. Voreinstellung in der App änderbar. |



## Entscheidungen aus Punkt 8 (04.12.2026)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-083 | Das QR-Formular speichert nur Betreff, optionalen Ort, Beschreibung, Status und Zeitstempel. Es fragt keine Mieternamen oder Kontaktdaten ab und speichert keine IP-Adresse. | Datenminimierung; für die Hausverwaltung ist die geschilderte Meldung zunächst ausreichend. | Kontaktdaten und Rückfragen direkt im Formular; IP-basierte Sperre | **Vorschlag:** Mieter-Meldungen 24 Monate aufbewahren und danach automatisch löschen; Benachrichtigung nur in der App, nicht per E-Mail; freiwillige Kontaktdaten bleiben abgeschaltet. Begründung: Nachweise für die Verwaltung, aber keine Daten auf Vorrat. Voreinstellung: Einstellungen → Betrieb → Aufbewahrung, dort änderbar. |



## Entscheidungen aus Punkt 9 (Baustellen-Chat)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-084 | Je Auftrag gibt es einen internen Textchat. Aktive Teammitglieder desselben Betriebs dürfen lesen und schreiben. Absender und Zeitstempel setzt die Datenbank; Nachrichten sind unveränderlich. Keine Anhänge und kein kostenpflichtiger Echtzeit- oder Nachrichtendienst. | Teamabsprachen bleiben beim Auftrag, sind mandantengetrennt und nachvollziehbar; kein zusätzlicher Anbieter oder Tarif ist nötig. | Änderbare Nachrichten, externe Chat-Anbieter, Anhänge | **Vorschlag:** Chat-Nachrichten 24 Monate aufbewahren und danach automatisch löschen; Benachrichtigung nur in der App (kein E-Mail-Versand, kein Push); der Chat lädt weiterhin manuell neu. Begründung: Teamabsprachen bleiben ein halbes Jahr nachvollziehbar, danach nicht länger als nötig. Voreinstellung in der App änderbar. |
| E-085 | Für Factur-X (CII) und XRechnung (UBL) schreibt Kundario die **Steuernummer als gesetzliche Registrierung (BT-30)** mit, wenn keine USt-IdNr. (BT-31) eingetragen ist. | BR-CO-26 verlangt eine Verkäuferkennung; viele kleine Betriebe führen nur eine Steuernummer. Ohne diese Angabe hat der KoSIT-Validator die Rechnung abgelehnt. | USt-IdNr. zur Pflicht machen und die Rechnung sonst blockieren | **umgesetzt** (KoSIT-Prüfung von Schema und Regeln grün) |



## Entscheidungen aus Auftrag 3 (04.12.2026)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-086 | **Paket am Betrieb** (`betriebe.paket`, `start`/`pro`) und **seltene Funktionen mit Schalter** (`kalkulation.bereiche`). Voreinstellung: alles sichtbar; erst der **Startassistent** schaltet auf Start und blendet Lager, Plantafel, GAEB, Datanorm, Bankabgleich und Automatisierung aus. Ausblenden ist nie Löschen. | Ein bestehender Betrieb darf nichts verlieren; ein neuer sieht nur, was er braucht (Ü3). Bestehende Betriebe bleiben Pro (Migration 024). | Pro-Funktionen sofort verstecken (hätte bestehende Abläufe und Tests gebrochen) | **umgesetzt** |
| E-087 | **„In Pro enthalten“ statt Verstecken** (überschreibt die Ausblendung aus E-056/E-024): Ein Start-Betrieb sieht die eingeschalteten Pro-Bereiche mit Hinweis und behält die Daten. | Auftrag 3, Teil 1: Start sperrt sichtbar, nicht heimlich. | Pro-Bereiche hart sperren | **umgesetzt** |
| E-088 | **Ein Hauptknopf je Ansicht wird beim Rendern durchgesetzt**: der erste `.btn-signal` bleibt, weitere werden ruhig (`.btn-outline`). Dazu das Glossar `docs/BEGRIFFE.md`. | So kann keine Erweiterung zwei Hauptknöpfe zeigen; Wörter bleiben überall gleich (Ü5). | Nur von Hand aufräumen (driftet wieder) | **umgesetzt** |
| E-089 | **Online bezahlen bleibt ausgeschaltet**: Feld `rechnungen.zahlungslink` und Schalter `kalkulation.zahlungslink.aktiv` (Standard aus). Anbietervergleich in der Tabelle unten; kein Anbieter wird eingeschaltet, nichts kostet Geld. | Auftrag 3, K4: vorbereiten, nicht aktivieren. Ohne Freigabe erscheint im Kundenportal kein Link. | Link sofort zeigen | **vorbereitet, aus** |
| E-090 | **Sprachaufmaß ohne Server-KI**: Web Speech API des Geräts oder dasselbe Feld zum Tippen, Parser in `app/js/aufmass_sprache.js`; Zahlwörter, „komma“, „mal“ und m/m²/m³/Stk./h werden lokal erkannt. | Auftrag 3, K1: kostenlos und ohne Datenweitergabe; in der CI als Sprachprüfung nicht möglich, deshalb Tests mit getipptem Text. | Server-KI (kostenpflichtig, nicht freigegeben) | **umgesetzt** |
| E-091 | **Eingangsrechnung per Foto** erweitert `beleg_lesen.js`: Lieferant, Datum, Netto/Brutto, Satz, Rechnungsnummer und Auftragsvorschlag; gebucht wird erst nach Bestätigung. Trefferquote steht im Testbericht. | Auftrag 3, K2: bestehendes Belegauslesen auf dem Gerät erweitern, keine echten Belege in Tests. | Neuer Anbieter für Belegauslesen | **umgesetzt** |
| E-092 | **Rückruf statt Telefon-KI**: `anfragen.rueckruf`/`rueckruf_zeitfenster`, Funktion `anfrage_rueckruf_setzen` (ohne Anmeldung), Anzeige oben in „Heute entscheiden“. | Auftrag 3, K3: kostenlos und ohne Anbieter. | Telefon-KI (kostenpflichtig, nicht freigegeben) | **umgesetzt** (Website-Feld vorbereitet) |
| E-093 | **Export mit einem Tipp**: eigenes ZIP (ohne Bibliothek) mit allen Tabellen als JSON und jeder gestellten Rechnung als PDF und XML. | Auftrag 3, V1: „Ihre Daten gehören Ihnen“ muss auch ohne Anbieter funktionieren. | Nur JSON (ohne PDF/XML) | **umgesetzt** |

### Anbieter-Vergleich Online-Bezahlen (E-089, nur Vorbereitung, nichts eingeschaltet)

| Anbieter | Gebühr je Zahlung | Grundgebühr | Belegbar? |
|---|---|---|---|
| Stripe (Payment Links) | 1,5 % + 0,25 € für Karten im EWR | keine | Preise öffentlich, Stand 12/2026 |
| Mollie | 1,8 % + 0,25 € für Karten im EWR | keine | Preise öffentlich, Stand 12/2026 |
| PayPal (Checkout) | 2,49 % + 0,35 € (Waren und Dienstleistungen) | keine | Preise öffentlich, Stand 12/2026 |
| GiroCode/SEPA-Überweisung | 0 € | keine | bereits eingebaut, ohne Anbieter |

Eine Aktivierung braucht Dominiks Freigabe (Kosten, Vertrag) und einen Anbieter-Schlüssel; bis dahin bleibt der Schalter aus.

### Anbieter-Vergleich Telefon-KI (K3, nur Vorbereitung, nichts eingeschaltet)

| Anbieter | Preis (öffentlich, Stand 12/2026) | Bemerkung |
|---|---|---|
| Twilio Programmable Voice | ab ca. 0,0075 €/Minute plus Sprachmodell | Anrufannahme und Ansage kostenpflichtig |
| Vapi | ab ca. 0,05 $/Minute plus Modell | KI-Sprachagent, US-Anbieter |
| Synthflow | Tarif ab ca. 40 $/Monat | KI-Sprachagent |

Für den Pilot reicht der Rückruf-Wunsch: er kostet nichts und braucht keinen Anbieter.


### Nachtrag 04.12.2026 (Rückmeldung Dominik, CI rot)

| Nr. | Entscheidung | Warum | Alternativen | Status |
|---|---|---|---|---|
| E-094 | **Das Paket setzt nur der Betreiber** (Rolle `service_role`); `betrieb_paket_setzen` ist für `anon` und `authenticated` gesperrt. | Ein Betrieb darf seine Edition nicht selbst freischalten (E-049). Der Test prüft die Rechte mit `has_function_privilege`. | Recht in der Funktion prüfen (umgehbar über direkte Updates) | **umgesetzt** |
| E-095 | **Zahlungslink je Rechnung freigeben** (`rechnungen.zahlungslink_aktiv`, Standard aus); der Schalter in Einstellungen → Bereiche setzt die Freigabe für alle Rechnungen mit Link. | Im Kundenportal kommen nur Rechnungsdaten an, keine Betriebseinstellungen – so bleibt die Freigabe dort prüfbar und „ohne Freigabe kein Link“ gilt wirklich. | Schalter am Betrieb in das Portal liefern (bräuchte eine Änderung der Portal-Funktion) | **umgesetzt** |
| E-096 | **Live nur nach ausdrücklichem „Veröffentlichen“**; die frühere Dauerfreigabe ist gestrichen. | Dominiks Anweisung „STOPP für Live“; grüne CI allein genügt nicht. | Dauerfreigabe bei grüner CI | **umgesetzt** (AGENTS.md Abschnitt 0 und 2) |
