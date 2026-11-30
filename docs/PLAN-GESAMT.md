# Kundario – Gesamtplan: ein Programm statt HERO, plancraft und Lexware Office

**Stand:** 30. November 2026
**Grundlage:** Auftrag „Funktionsumfang Kundario – ersetzt HERO, plancraft und Lexware Office“ (ersetzt alle früheren Einschränkungen des Funktionsumfangs). Preise sind vorerst nachrangig.
**Status:** **freigegeben am 30.11.2026.** Dominik hat alle technischen Entscheidungen, neue Migrationen (013 ff.), das Veröffentlichen nach grünen Tests und die Website-Texte freigegeben. Weiterhin **nicht** erlaubt: Käufe, Buchungen, Verträge, Anträge (ELSTER/ITSG/BaFin), Preisänderungen, Rechtstexte als „geprüft“ ausgeben. Jede Entscheidung steht in `docs/ENTSCHEIDUNGEN.md`.

---

## 0. Offene Punkte, die nur Dominik entscheiden kann

| Nr. | Offener Punkt | Warum nur er | Dringlich |
|---|---|---|---|
| **O1** | **Launch-Umfang April 2027 bestätigen.** Mein Vorschlag: fertig zum Launch = Grundlagen, Kunden/Vertrieb, Angebot/Kalkulation/Auftrag, Rechnung (ZUGFeRD+XRechnung), Ausführung/Personal, Hausverwaltung+Fristen, Lager-Grundlagen, Auswertung. **Nicht** zum Launch: doppelte Buchhaltung, Bankabgleich, ELSTER-Übermittlung, Lohnabrechnung. | Nur er entscheidet, was „fertig“ heißt | **sehr hoch** |
| **O2** | **ITSG-Systemprüfung für Lohn:** selbst machen (Aufwand, Jahresprüfung) oder Lohn beim Steuerberater/Lohnbüro lassen? | Kosten-, Zeit- und Risikoentscheidung | hoch |
| **O3** | **ELSTER/ERiC-Registrierung:** Herstellerregistrierung beim Bayerischen Landesamt für Steuern (kostenlos, Prüfung). Soll ich sie vorbereiten, damit er sie einreicht? | Nur er kann als Hersteller auftreten | hoch |
| **O4** | **Bankanbindung:** Anbieter wählen (finAPI öffentlich ab 60 €/Monat + PSD2-Lizenz 200–300 €/Monat; Tink und fino auf Anfrage). Kostenpflichtige Buchung braucht seine Zustimmung. | Geldentscheidung | hoch |
| **O5** | **Preise/Editionen** aus dem Businessplan bleiben gültig (Start/Pro); Auswirkung des größeren Umfangs offen. | Preisentscheidung | später |
| **O6** | **Rechtstexte** (Datenschutz, Nutzungsbedingungen, AV-Vertrag, Verfahrensdokumentation) vor dem ersten Kunden. | Beauftragung | vor Pilot |
| **O7** | **Hosting/Umzug** (privat + Cloudflare) und Domain – unverändert offen. | Freigabe | später |
| **O8** | **Name/Marke** ungeklärt. | Entscheidung | später |

---

## 1. Kurzfassung – ehrlich

1. **Das Ziel ist erreichbar, aber nicht alles zum Launch.** Die Lücke ist real: HERO und plancraft haben **keine Buchhaltung und keine Lohnabrechnung**; Lexware Office hat **keinen Handwerksbetrieb** (keine Plantafel, kein Aufmaß, keine Baustellendokumentation, kein Lager).
2. **Was heute im Code steht** (nicht im Echtbetrieb getestet): Anfragen, Angebote, Aufträge, Termine, Plantafel, Aufmaß, Berichte mit Unterschrift, Zeiterfassung, Material/Lager, Katalog, Wartungen, Protokolle, Rechnungen mit XRechnung, Zahlungen, Mahnwesen (2 Stufen), Kasse, DATEV-Export, Belege aus E-Rechnungen, Finanzübersicht, Fristen für Hausverwaltungen, Rollen mit Mandantentrennung, Kundenportal. Das ist bereits ein großer Teil von HERO und plancraft.
3. **Was fehlt, um Lexware Office zu ersetzen:** doppelte Buchhaltung mit vollständigem SKR03/SKR04, EÜR, BWA, Anlagenverzeichnis, Bankabgleich (PSD2 über zugelassenen Anbieter), ELSTER-Übermittlung, Lohnabrechnung mit ITSG-Zertifikat.
4. **Was fehlt, um HERO/plancraft ganz zu ersetzen:** ZUGFeRD mit Validierung, Nummernkreis und Unveränderbarkeit serverseitig, GAEB-Export, IDS-Connect, KI-Aktionen im ganzen Programm, KI-Telefon, Wareneingang mit Scan, Import aus den drei Programmen.
5. **Aufwand:** bis April 2027 realistisch **Stufen 1–3** (unten). Buchhaltung und Lohn sind **Stufe 4–6** – Lohn erst nach ITSG-Systemprüfung.
6. **Ich kann hier nichts ausführen** (kein Postgres, kein Browser, kein Projektzugang). „Vorhanden“ heißt: Code gelesen. „Getestet“ heißt erst getestet, wenn CI oder Dominik es laufen ließ.

---

## 2. Architektur, die alle Module trägt

```mermaid
flowchart TB
  subgraph UI["Eine Oberfläche, eine Codebasis (PC und Handy)"]
    B["Büro: Kunden, Angebote, Buchhaltung, Auswertung"]
    M["Baustelle: Tagesplan, Fotos, Aufmaß, Bericht, Unterschrift"]
    O["Ohne Konto: Mieter-Meldung, Angebot, Rechnung, Portal"]
  end
  subgraph CORE["Kundario-Kern"]
    R["Anmeldung, Rollen, Rechte (bis Feldebene)"]
    D["Postgres + Row-Level-Security (ein Datensatz je Betrieb)"]
    F["Dateien (privat, je Betrieb, GoBD-Ablage)"]
    P["Module, Editionen, Feature-Flags"]
    J["Hintergrundjobs: Erinnerungen, Fristen, Mahnstufen, Mails"]
    X["Exporte: CSV, PDF, DATEV, ZUGFeRD, XRechnung, GAEB"]
    A["Protokoll und Verfahrensdokumentation"]
  end
  subgraph MOD["Fachmodule (andockbar)"]
    M1["Vertrieb: Anfragen, Kunden, KI-Vorprüfung, Nachfassen"]
    M2["Angebot, Kalkulation, Auftrag, Dokumente"]
    M3["Ausführung: Plantafel, Zeit, Aufmaß, Berichte, Personal"]
    M4["Einzigartig: Hausverwaltung, Mieter, Fristen, Makler"]
    M5["Lager und Einkauf"]
    M6["Rechnung, Zahlung, Mahnung"]
    M7["Finanzen: Belege, Buchhaltung, Bank, Steuer, Lohn"]
    M8["Auswertung: Entscheidungsliste, Morgenbericht, Kennzahlen"]
  end
  subgraph ADAPTER["Schnittstellen (freiwillig, nie Pflicht)"]
    A1["Lexware Office / sevDesk / DATEV"]
    A2["finAPI / Tink / fino (PSD2)"]
    A3["ELSTER ERiC"]
    A4["IDS-Connect / Datanorm / GAEB"]
    A5["E-Mail, Kalender, WhatsApp"]
  end
  B --> R
  M --> R
  O --> D
  R --> D
  D --> F
  D --> P
  J --> D
  D --> X
  MOD --> D
  X --> ADAPTER
```

**Feste Regeln (Modul 1):**
- **Ein Datenmodell:** jede Tabelle trägt `betrieb_id`, jede ist per RLS geschützt; neue Module bringen Tabellen mit, keine neuen Rechte-Muster.
- **Ein Rechte-Modell:** `darf(bereich, aktion)`; Rollen `gf`, `buero`, `aussen`, `monteur`, `hv`, `makler`; Mieter ohne Konto (Token).
- **Modul-Registry** (`K.module`): `id, titel, stufe, recht, paket, status`; Navigation und Gates entstehen daraus.
- **Schnittstellen-Schicht:** Tabelle `integrationen` + Adapter je Anbieter; Geheimnisse nur in Edge-Function-Secrets.
- **Vollständiger Export:** jede Fach-Tabelle als CSV + ZIP je Betrieb – Grundlage für „Umzug in einem Tag“ und für die GoBD-Abgabe.

---

## 3. Datenmodell – Erweiterungen je Modul

| Modul | Neue/erweiterte Tabellen |
|---|---|
| **I Grundlagen** | `betriebe.art`, `betriebe.edition`, `betriebe.modul`, `integrationen`, `zahlungsdaten` (Anbieter-Consent), `aenderungsprotokoll` (unveränderbar), `verfahrensdoku` (versioniert) |
| **A Vertrieb** | `anfragen` (+ `kanal`, `rohtext`, `ki_vorschlag`, `dublette_von`), `postfach_konten`, `nachfass_regeln`, `kundenportal_zugaenge` |
| **B Angebot/Auftrag** | `angebote` (+ `version`, `gaeb_datei`), `kalkulation` (Material, Lohn, Zuschlag, Gewinn), `dokumente` (+ `art`), `vorlagen`, `artikel` (+ `datanorm_nr`, `ek`, `zuschlag`) |
| **F Rechnung** | `rechnungen` (+ `storno_von`, `korrektur_von`, `e_rechnung_format`, `xml_pfad`, `validiert_am`, `validierungsbericht`), `nummernkreise`, `mahnstufen`, `mahnzinsen` |
| **C Ausführung** | `plantafel` (Mitarbeiter/Kolonnen/Fahrzeuge), `zeiten` (+ `art`: Arbeit/Fahrt/Pause), `arbeitszeitkonten`, `abwesenheiten`, `aufmasse`, `berichte` (+ `art`: Regie/Bautage/Abnahme/Mängel/Bedenken), `protokolle`, `mitarbeiterakte` |
| **D Einzigartig** | `objekte`, `einheiten`, `meldungen`, `vergaben` (zwei Betriebe), `fristen`, `frist_nachweise`, `makler_objekte`, `ki_aktionen` (Vorschlag → Freigabe) |
| **E Lager** | `lager`, `lagerorte`, `bewegungen`, `bestellungen`, `bestellpositionen`, `wareneingaenge`, `barcodes` |
| **G Finanzen** | `belege` (+ `ocr_daten`, `pruefstatus`, `hash`), `konten` (SKR03/04), `buchungen`, `buchungsvorschlaege`, `bankkonten`, `bankumsaetze`, `zuordnungen`, `anlagen`, `afa_laeufe`, `elster_uebermittlungen`, `lohn_mitarbeiter`, `lohnabrechnungen`, `lohn_meldungen` |
| **H Auswertung** | `kennzahlen` (materialisiert), `berichte_definitionen` |

**Bewusste Entscheidung:** Positionen bleiben zunächst als JSON im Dokument (beim Versand eingefroren). Eine normalisierte `positionen`-Tabelle kommt mit der Nachkalkulation je Position (Modul B) – per Migration, ohne Datenverlust.

---

## 4. Reihenfolge der Module (Vorschlag: I → A → B → F → C → D → E → H → G)

| Stufe | Modul | Was fertig wird | Aufwand (Arbeitstage, mich) | Zum Launch April 2027? |
|---|---|---|---|---|
| **1** | **I Grundlagen** | Datenbank, RLS, Rollen, Modul-Registry, Editionen/Feature-Flags, Protokoll, vollständiger Export, CI mit Postgres, Import-Gerüst | 8–10 | **ja** |
| **1** | **A Kunden und Vertrieb** | Kundenakte, Anfragen aus Formular/Portal, KI-Vorprüfung (Vorschlag + Freigabe), Pipeline, Nachfassen mit Freigabe, Kundenportal | 8–10 (vieles vorhanden) | **ja** |
| **2** | **B Angebot, Kalkulation, Auftrag** | Katalog/Datanorm, Kalkulation, Vorlagen, alle Dokumente, Nachtrag, Abnahme, Nachkalkulation, GAEB-Export, IDS-Connect optional | 10–14 | **ja**, IDS danach |
| **2** | **F Rechnung und Zahlung** | Nummernkreis in der DB, Unveränderbarkeit, Storno/Korrektur verknüpft, **ZUGFeRD + XRechnung** mit KoSIT-Prüfung, Mahnwesen mit Zinsen, Bezahlcode | 12–16 | **ja** (E-Rechnung ist Pflicht) |
| **3** | **C Ausführung und Personal** | Plantafel mit Konflikten, Zeit (Arbeitszeitgesetz), Abwesenheiten, Aufmaß, Berichte, Checklisten, Mitarbeiterakte, App-Offline | 10–14 | **ja** |
| **3** | **D Einzigartig** | Hausverwaltung ↔ Mieter ↔ Handwerker, Fristen-Service, Makler, KI-Aktionen im Programm, Entscheidungsliste, Geldkalender, Rechnungsreife | 12–16 | **ja** (Kern; Makler danach) |
| **3** | **E Lager und Einkauf** | Lager mit Bestand/Mindestmenge, Fahrzeuglager, Bestellung, Wareneingang, Verbrauch je Auftrag, Barcode-Scan | 8–10 | **Grundlagen ja**, Scan/Wareneingang danach |
| **4** | **H Auswertung** | Morgenbericht, Entscheidungsliste, Umsatz/Deckungsbeitrag, Angebotsquote, Auslastung, Liquidität | 6–8 | **ja** (aus vorhandenen Daten) |
| **4** | **G Finanzen Teil 1** | Belegarchiv GoBD, OCR-Vorschläge, Kassenbuch, USt-Auswertung, DATEV-Export, offene Posten Kunden/Lieferanten | 10–12 | **ja** |
| **5** | **G Finanzen Teil 2** | Doppelte Buchhaltung SKR03/04 mit Kostenstellen, EÜR, BWA, Anlagenverzeichnis, Bankabgleich (finAPI), Überweisungen | 25–35 | **nein** – Q3/Q4 2027 |
| **5** | **G Finanzen Teil 3** | ELSTER-Übermittlung (ERiC), Zusammenfassende Meldung | 8–12 | **nein** – nach Herstellerregistrierung |
| **6** | **G Lohn** | Lohn/Gehalt mit Pflichtmeldungen | 40–60 + ITSG-Prüfung | **nein** – frühestens 2028 |

**Summe bis Launch (Stufen 1–4): ca. 74–94 Arbeitstage** meiner Arbeit. Mit einem Entwickler bis April 2027 ist das **sehr ambitioniert**; realistisch ist ein Launch mit Stufe 1–3 vollständig und Stufe 4 teilweise. Deshalb O1.

**Ehrliche Konsequenz:** Ein vollständiger Lexware-Ersatz (Buchhaltung **und** Lohn) ist bis April 2027 nicht seriös zusagbar. Bis dahin liefert Kundario Rechnungen, Belege, Kasse, DATEV-Export und USt-Auswertung; **Buchen und Lohn** bleiben beim Steuerberater oder in Lexware Office. Ab Q3 2027 übernimmt Kundario die Buchhaltung, Lohn frühestens 2028.

---

## 5. Pflichtprüfungen und Zulassungen (belegt am 30.11.2026)

| Thema | Was gilt | Quelle | Folge für Kundario |
|---|---|---|---|
| **GoBD** | BMF-Schreiben **28.11.2019** (BStBl I S. 1269), Änderung **11.03.2024**; Unveränderbarkeit (§ 146 Abs. 4 AO), Protokollierung, **Verfahrensdokumentation für jedes DV-System** (Rz 151–155); **keine Testate Dritter** (Rz 179–181) | ao.bundesfinanzministerium.de, Anhang 64 | Protokoll unveränderbar, Export im Ursprungsformat, Doku versioniert – **„GoBD-zertifiziert“ nicht behaupten** |
| **E-Rechnung** | ZUGFeRD (EN 16931) und XRechnung; Prüfung mit **KoSIT-Validator** (Apache 2.0) | github.com/itplr-kosit/validator | beide Formate, Prüfung im CI, Bericht je Testrechnung |
| **ELSTER/ERiC** | **Herstellerregistrierung** → Prüfung durch den **IuK-Bereich des Bayerischen Landesamts für Steuern** → Zugang (wenige Tage) → ERiC laden → **Hersteller-ID**. Kostenlos, **kein Anspruch** auf einen Account | elster.de/elsterweb/infoseite/entwickler | O3: Registrierung durch Dominik, Übermittlung erst danach |
| **PSD2/Bank** | Kontoinformationsdienste sind **registrierungspflichtig** (§§ 10, 11, 34 ZAG); Software kann die **Lizenz eines zugelassenen Anbieters** nutzen (Praxis belegt) | bafin.de; finapi.io/preise; tink.com/pricing | kein eigenes BaFin-Verfahren; Anbieter einbinden (O4) |
| **ITSG/Lohn** | Nur **systemgeprüfte Programme** dürfen Entgeltmeldungen senden (§ 22 DEÜV, § 95b SGB IV); Prüfung **nur durch die ITSG** mit Renten-/Unfallversicherung und BA; **Pilotprüfung** mit mindestens zwei Anwendern und **drei Abrechnungsmonaten** innerhalb **neun Monaten**; Zertifikat **ein Jahr** gültig, jährliche Qualitätssicherung; Prüfungen **kostenfrei**, Reisekostenpauschale 450 €, zusätzliche Beratungsstunde 140 € | itsg.de/produkte/systemuntersuchung; gkv-ag.de/systemuntersuchung | O2: Lohn erst nach Zertifikat; bis dahin Export |

**Kontoschnittstellen (öffentliche Preise):**

| Anbieter | Preis | Bedingungen |
|---|---|---|
| **finAPI** | Access B2C bis 200 Nutzer **60 €/Monat**; **PSD2-Lizenz KID 200 €/Monat**, KID+ZAD **300 €/Monat**; kumulativ, netto zzgl. USt. | Fremdlizenz ausdrücklich möglich; ohne eigene Lizenz finAPI-WebForm nötig; 30 Tage Testsystem |
| **Tink** | keine öffentlichen Preise | „Tink’s license **oder** eigene Lizenz“ |
| **fino** | keine öffentlichen Preise | BaFin-zertifizierter KIDL/ZADL, Hosting in Deutschland |
| Qwist (ehem. figo) | keine Preise gefunden | 3.600+ Institute |

---

## 6. Was Dominik selbst tun muss

| Aufgabe | Wann | iPhone? | Kosten/Dauer |
|---|---|---|---|
| **O1 Launch-Umfang bestätigen** | jetzt | ja | – |
| **AVV** ist geklärt (automatisch in den Supabase-Bedingungen) – Screenshot ablegen | erledigt | ja | 0 € |
| **ELSTER-Herstellerregistrierung** (Firma, Webseite, Begründung) | vor Modul G Teil 3 | ja (Formular) | 0 €, Prüfung einige Tage |
| **Bankanbieter beauftragen** (finAPI empfohlen) | vor Modul G Teil 2 | nein (Vertrag) | ab ~260 €/Monat |
| **ITSG-Entscheidung** (Lohn selbst oder beim Lohnbüro) | vor Modul 6 | nein | Prüfung kostenfrei, Reisekosten möglich |
| **Verfahrensdokumentation** prüfen lassen | vor Pilot | nein | Beratungszeit |
| **Rechtstexte** (Datenschutz, AGB, AV-Vertrag) | vor dem ersten Kunden | nein | Kanzlei/Abo |
| **Migrationen einspielen** (Sammel-Update + neue Migrationen) | bei jedem Paket | ja (SQL-Editor) | Minuten |
| **Handtest auf dem iPhone** (Login, Anfrage, Angebot, Rechnung, Foto, Unterschrift) | je Paket | ja | 10 Minuten |

---

## 7. Risiken (ungeschminkt)

1. **Umfang gegen Zeit:** 74–94 Arbeitstage bis Launch sind für eine Person ambitioniert. Buchhaltung und Lohn sind **nicht** bis April 2027 machbar.
2. **Lohn ist reguliert:** ohne ITSG-Zertifikat keine Meldungen; Prüfung kostenfrei, aber lang (Pilotprüfung bis 9 Monate) und jährlich nachzuweisen.
3. **Buchhaltung ist Haftung:** Fehler in Buchung, USt und Abschreibung haften beim Kunden. Ohne Steuerberater-Prüfung und Verfahrensdokumentation wird Modul G Teil 2 nicht ausgeliefert.
4. **Bankzugriff:** ohne zugelassenen Anbieter kein Kontozugriff; dessen Kosten laufen ab dem ersten Tag.
5. **ZUGFeRD-PDF** ist der schwierigste technische Teil (PDF/A). XRechnung bleibt der Rückfallweg.
6. **Ich kann nichts ausführen.** „Fertig“ braucht CI oder einen Handtest durch Dominik.
7. **Zwei Programme ersetzen heißt doppelte Erwartung:** Wer aus HERO kommt, erwartet Plantafel, App und KI auf diesem Niveau; wer aus Lexware kommt, erwartet Buchhaltung auf diesem Niveau. Beides gleichzeitig ist nicht sofort erreichbar – die Reihenfolge oben ist der ehrliche Weg.

---

## 8. Nächster Schritt

1. **O1 beantworten** (Launch-Umfang). Danach beginne ich **Modul I** und melde Testergebnis.
2. Parallel kann Dominik **O3** (ELSTER-Registrierung) anstoßen – die Prüfung dauert Tage.
3. **O2 und O4** entscheiden, bevor die betroffenen Module beginnen – nicht früher.

**Nichts wird gebaut, veröffentlicht oder kostenpflichtig gebucht, bevor Dominik freigibt.**
