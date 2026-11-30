# Funktionsvergleich: HERO · plancraft · Lexware Office · Kundario

**Stand:** 30. November 2026
**Zweck:** Belegen, dass ein Betrieb mit Kundario **kein HERO, kein plancraft und kein Lexware Office** mehr braucht – und wo Kundario besser wird.
**Regel:** In der Spalte „Kundario heute“ steht nur, was **im Code vorhanden** ist (nicht im Echtbetrieb getestet). „Kundario Ziel“ nennt den konkreten Vorteil.

**Legende:** ✓ vorhanden · ~ teilweise/anders · – nicht gefunden · ? unklar/nicht belegt

## Quellen (alle abgerufen am 30.11.2026)

| Programm | Quelle |
|---|---|
| HERO | `hero-software.de/features` (Feature-Liste), `hero-software.de/preise` (Select / OS / OS Plus), `hero-software.de/ai/voice`, `/finance/wallet`, `/automation/copilot` |
| plancraft | `plancraft.com/de-de` (Funktionsübersicht), `plancraft.com/de-de/funktionen` (Unterseiten), `plancraft.com/de-de/produktupdates` (Änderungsprotokoll 2025/2026), Hilfe-Center `help.plancraft.com` (Dokumenttypen) |
| Lexware Office | `lexware.de/funktionen/` (60+ Funktionsseiten), `/rechnungssoftware/`, `/buchhaltungssoftware/`, `/funktionen/belegerfassung/`, `/funktionen/kundencenter/`, Hilfe-Center (Kontenrahmen) |
| Lexware Lohn & Gehalt | `lexware.de/funktionen/lohnabrechnung/` |
| Zulassungen | ITSG `itsg.de/produkte/systemuntersuchung`, GKV-AG `gkv-ag.de/systemuntersuchung` (Preisgestaltung ab April 2026), ELSTER `elster.de/elsterweb/infoseite/entwickler`, BaFin `bafin.de` (Zahlungsdienste), GoBD: BMF-Schreiben 28.11.2019 (BStBl I S. 1269), Änderung 11.03.2024, AO-Anhang 64 |
| Kontoschnittstellen | `finapi.io/preise`, `tink.com/pricing`, `psd2-openbanking.de` (fino), `qwist.com` |

---

## A. Kunden und Vertrieb

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Kundenverwaltung/Kontakte | ✓ „Kunden-Verwaltung“ | ✓ „Stammdaten“ | ✓ „Kontakte verwalten“ | ✓ `kunden` + Kundenakte | Kundenakte als einziger Ort: Anfragen, Angebote, Aufträge, Rechnungen, Fotos, Fristen – ohne Modulwechsel |
| Kundenakte mit Historie | ✓ (CRM) | ✓ Projektmappe | ✓ Kundenmanager (Notizen, Dateien) | ✓ `verlauf` je Vorgang | Automatischer Verlauf aus allen Aktionen, mit Zeitstempel und Bearbeiter; Kunde sieht seinen Teil im Portal |
| Objekte/Adressen je Kunde | ~ | ✓ Projektadressen | ~ Rechnungsadresse | ✓ Kunden + Auftragsorte | Objekte mit Einheiten und Fristen (Hausverwaltung) statt nur Adressfeld |
| Dokumente je Kunde | ✓ DMS | ✓ Dateiablage | ✓ | ✓ `dokumente` | Dokument mit einem Klick aus Vorgang erzeugen und ablegen (Angebot, Rechnung, Bericht, Protokoll) |
| Notizen/Wiedervorlagen | ✓ | ~ | ✓ | ✓ Aufgaben | Wiedervorlage landet in der Entscheidungsliste, nicht in einem Zettelkasten |
| Anfragen aus Web-Formular | ~ | – (nur Share-Link) | – | ✓ `anfragelink` + Portal | Ein Link je Betrieb, Anfrage landet direkt im Trichter – auch für Hausverwaltungen |
| Anfragen aus E-Mail-Postfach | – | ✓ eigener E-Mail-Account (Juli 2026) | – | ✗ | Postfach anbinden (IMAP), Anfrage automatisch als Vorgang – optional, nie Pflicht |
| Telefon-Anfragen (KI) | ✓ HERO Voice | ✓ PORTA (Beta) | – | ✗ (Funktion vorbereitet, nicht aktiv) | Anruf wird Vorgang mit Zusammenfassung, Ort, Rückrufnummer – Freigabe durch Menschen |
| WhatsApp-Anfragen | – | ~ „kommt bald“ | – | ✗ | Später: WhatsApp Business als Kanal, keine Pflicht |
| Dubletten-Erkennung | – | ✓ (Eingangsrechnungen) | ~ | ~ (nur Belege) | Dublettenprüfung für Kunden und Anfragen vor dem Anlegen |
| KI-Vorprüfung der Anfrage | ✓ HERO AI (Report/Command) | ✓ KI-Angebot | – | ✗ | Gewerk, Dringlichkeit, Ort, fehlende Angaben, Antwortvorschlag – in einem Schritt |
| Pipeline mit Status | ✓ Auftragsabwicklung | ✓ Auftragsverwaltung | – | ✓ `anfragen.status` | Status plus „warum verloren“ (Preis-Feedback) – das hat keiner der drei |
| Automatisches Nachfassen | ~ (Copilot) | ✓ | ~ Mahnwesen nur Rechnungen | ✓ Nachfassen-Liste (manuell) | Nachfassen nach 3/7/14 Tagen mit Freigabe, Erinnerung im Programm – keine Mail nötig |
| Kundenportal | – | ~ Share-Link | ✓ Kundencenter (M–XL) | ✓ Token-Portal (Angebot, Rechnung, Auftrag) | Portal ohne Konto, mit Foto-Upload, Freigabe und Unterschrift – auch für Mieter-Meldungen |
| Bewertungen/Google-Profil | – | – | – | ~ (Marketing-Modul beschrieben) | Bewertungsbitte nach Abnahme, Antwortvorschläge – im Ablauf statt separates Tool |

## B. Angebot, Kalkulation, Auftrag

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Artikel-/Leistungsstamm | ✓ | ✓ | ✓ Produkte | ✓ `artikel` | Ein Stamm für Leistung, Material, Lohn, Text – mit EK, Zuschlag, Preis |
| Datanorm-Import | ✓ | ✓ | – | ✓ (Import vorhanden) | Import mit automatischem Materialzuschlag und Ordnerstruktur |
| GAEB (Import/Export) | ✓ | ✓ X80–X86 | – | ~ (Import) | Angebotsabgabe als GAEB zurückgeben – mit Prüfung vor dem Export |
| IDS-Connect (Großhändler) | ✓ | ✓ | – | ✗ | Optional: Preise und Bestand beim Großhändler holen; ohne Anbindung volle Funktion |
| Excel/CSV-Import | ✓ | ✓ | ✓ | ✓ | Spaltenzuordnung mit Vorschau und Fehlerliste |
| Kalkulation (Material/Lohn/Zuschlag) | ✓ Kalkulationsprogramm | ✓ Tiefenkalkulation | – | ✓ | Kalkulation im Angebot, ohne separates Rechenblatt; Zuschlag je Position |
| Vorlagen/Textbausteine | ✓ | ✓ | ✓ | ✓ `vorlagen` | Vorlagen je Gewerk, KI-Vorschlag aus Stichworten |
| Eigenes Briefpapier/Logo | ✓ | ✓ | ✓ Layout-Designer | ✓ Logo | Ein Layout für alle Dokumente, PDF in einem Klick |
| Angebot | ✓ | ✓ | ✓ | ✓ | Aus Aufmaß und Katalog in Minuten; KI-Entwurf zum Prüfen |
| Nachtragsangebot | ✓ | ✓ | – | ~ | Nachtrag aus Regiebericht, ohne neu zu tippen |
| Auftragsbestätigung | ✓ | ✓ | ✓ | ✓ | Automatisch nach Annahme, mit Termin |
| Lieferschein | ✓ | ✓ | ✓ | ✓ | Mit Unterschrift am Handy |
| Regiebericht | ✓ | ✓ | – | ✓ | Mit Fotos, Material, Unterschrift – direkt in Rechnung |
| Abnahmeprotokoll | ✓ | ✓ | – | ✓ | Mit Mängeln, Fotos, Unterschrift, PDF an den Kunden |
| Digitale Unterschrift | ✓ | ✓ | – | ✓ | Auf dem Kundenhandy, ohne App und Konto |
| Bedenkenanzeige (VOB/B) | – | ✓ | – | ~ (Protokolle) | Vorlage mit Frist und Nachweis |
| Bautagesbericht | ✓ Baudokumentation | ✓ | – | ~ (Protokolle) | Tagesbericht aus Fotos und Notizen, Wetter optional |
| Nachkalkulation Soll/Ist | ✓ | ✓ (je Position) | – | ✓ (je Position) | Soll/Ist live, nicht am Monatsende – Warnung während der Baustelle |
| Auftragsverwaltung | ✓ | ✓ | – | ✓ | Ein Auftrag = eine Mappe: Termine, Berichte, Fotos, Rechnungen |
| Auftragsstatus/Pipeline | ✓ | ✓ | – | ✓ | Status mit „was fehlt noch zur Rechnung“ (Rechnungsreife) |
| Mehrere Gewerke/Abteilungen | ✓ | ✓ | – | ✓ | Ein Kern, Vorlagen je Gewerk |

## C. Ausführung und Personal

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Plantafel / Ressourcenplanung | ✓ Baustellenplaner | ✓ Plantafel | – | ✓ `planung` | Plantafel mit Konfliktwarnung, Fahrzeit und Vorschlag – Drag & Drop auf dem Handy |
| Kolonnen/Teams | ✓ | ✓ | – | ~ | Kolonnen als Einheit planen, nicht Person für Person |
| Fahrzeuge/Maschinen/Werkzeuge | ~ | ~ Geräte (angekündigt) | – | ~ | Ressourcen mit Verfügbarkeit und Wartung |
| Routen-/Fahrzeitvorschlag | – | – | – | ✗ | Route für den Tag, realistisch gerechnet – einzigartig in dieser Kombination |
| Mobile App (Web, offline) | ✓ HERO App | ✓ App | ✓ App | ✓ PWA + `sw.js` | Keine Installation, offline lesbar, ein Code für PC und Handy |
| Tagesplan auf dem Handy | ✓ | ✓ | – | ✓ | Mit Route, Checkliste und Ansprechpartner |
| Checklisten | ✓ | ✓ | – | ✓ `checklisten` | Checklisten je Gewerk, Vorlagen aus dem Katalog |
| Fotos am Handy | ✓ | ✓ | – | ✓ | Mit Auftrag, Zeitstempel, Galerie; offline nachreichen |
| Sprachnotizen | ~ | ✓ PORTA | – | ✓ (Aufmaß-Sprache) | Notiz sprechen, Text wird Vorgang oder Position |
| Aufmaß mobil mit Formeln | ✓ | ✓ | – | ✓ | Maßketten, Foto, Formel, sofort Fläche/Volumen |
| Aufmaß → Angebot | ✓ | ✓ | – | ✓ | Ein Klick, Preise ergänzen, fertig |
| Zeiterfassung (Kommen/Gehen, Pausen) | ✓ | ✓ | ✓ (Office-Integration) | ✓ `zeiten` | Mit Arbeitszeitgesetz-Prüfung, Pausen-Erinnerung |
| Projektzeiten | ✓ | ✓ | – | ✓ | Start/Stopp je Auftrag am Handy |
| Fahrzeiten | – | ✓ | – | ✗ | Fahrzeit als eigene Art, inkl. Zuschlag |
| GPS-Zeiterfassung | – | ✓ | – | ✗ | Projektvorschlag per Standort (nur mit Einwilligung) |
| Arbeitszeitkonto/Überstunden | ~ | ✓ | – | ~ | Saldo je Mitarbeiter, Auszahlung oder Freizeitausgleich |
| Abwesenheiten/Urlaub | ✓ | ✓ | ✓ Personalakte | ✓ (Ansätze) | Urlaubsplan mit Resttagen und Betriebsferien |
| Mitarbeiterakte | ✓ Personalverwaltung | ✓ Rollen/Rechte | ✓ digitale Personalakte | ~ `mitglieder` | Akte mit Vertrag, Nachweisen, Unterweisungen, Fristen |
| Wartungsverträge/Wartungsplaner | ✓ Außendienst | ~ | – | ✓ `wartungen` | Wartung wird automatisch Termin und Angebot |
| Mängelmanagement | ✓ | ~ | – | ~ | Mängel mit Frist, Foto und Nachweis |
| Baustellenchat | – | ✓ | – | ✗ | Chat je Auftrag – Büro und Baustelle, ohne WhatsApp-Verlust |

## D. Einzigartig bei Kundario (keiner der drei)

| Funktion | HERO | plancraft | Lexware Office | Kundario Ziel |
|---|---|---|---|---|
| Hausverwaltung ↔ Mieter ↔ Handwerker in einem Ablauf | – | – | – | ✓ Mieter meldet per QR am Objekt **ohne Konto**, Verwaltung gibt frei, Handwerker bekommt den Auftrag, alle sehen den Status |
| Fristen-Service je Objekt (§ 60b GModG, Rauchmelder, Legionellen, Feuerstättenschau, freie Fristen) | – | – | – | ✓ Erinnerung, Nachweis-Upload, Historie, Export |
| Makler-Bereich (Objektaufnahme, Handwerker für Renovierung) | – | – | – | ✓ Objekt, Mängelliste, Vergabe an Handwerker, Status |
| KI-Assistent, der im ganzen Programm handelt („Schreib das Angebot für Müller nach dem Aufmaß von gestern“) | ~ HERO Command/AI | ✓ KI-Angebot (eng) | ~ MCP für Buchhaltung | ✓ Vorschlag → Vorschau → Freigabe; jede Aktion protokolliert |
| Ein Programm für Büro, Baustelle, Endkunde, Verwaltung **und** Buchhaltung | – (Buchhaltung fehlt) | – (Buchhaltung fehlt) | – (Handwerk/Baustelle fehlt) | ✓ genau diese Lücke wird geschlossen |
| Preis-Feedback aus verlorenen Angeboten | – | – | – | ✓ Warum verloren, wie weit weg vom Preis – je Leistungsgruppe |
| Entscheidungsliste statt Dashboard | – | – | – | ✓ Was heute Geld kostet, nach Betrag und Wartezeit sortiert |
| Geldkalender je Kunde | ~ HERO Wallet (offene Posten) | ~ Mahnwesen | ✓ Offene-Posten-Liste | ✓ Zahldatum aus dem Verhalten **dieses** Kunden, „sicher verfügbar“ getrennt |
| Rechnungsreife-Ampel | – | – | – | ✓ Was fehlt, bis die Rechnung raus kann – mit Betrag |
| Stillstands-Rechnung | – | – | – | ✓ Warten auf Material × Stundensatz |
| Zusagen-Register („ich melde mich Montag“) | – | – | – | ✓ Jede Zusage mit Frist und Namen |

## E. Lager und Einkauf

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Lagerbestand mit Mindestmenge | ✓ Lagerverwaltung | – | – | ✓ `lager` | Bestand, Mindestmenge, Warnung – ohne Excel |
| Lagerorte/Fahrzeuglager | ✓ | – | – | ~ | Lagerorte je Fahrzeug/Baustelle |
| Barcode/QR-Scan am Handy | ~ | – | – | ✗ | Material scannen statt tippen |
| Materialverbrauch je Auftrag | ✓ | ✓ Materialerfassung | – | ✓ `material` | Verbrauch direkt in die Nachkalkulation |
| Bestellung beim Lieferanten | ✓ | ~ | – | ~ (E-Mail/Datei) | Bestellvorschlag aus Mindestmenge, Freigabe, Versand – ohne Anbindung per E-Mail |
| Wareneingang | ✓ | ~ | – | ✗ | Lieferschein → Bestand, Abweichung sichtbar |
| Eingangsrechnungen lesen (XRechnung/ZUGFeRD) | ✓ | ✓ KI-Scan | ✓ OCR | ✓ XML-Auslesen | Mit Prüfung gegen Bestellung, Vorsteuer, Zahlungsziel |
| Foto/Scan-Erkennung von Papierbelegen | ~ | ✓ | ✓ OCR | ✗ | Foto → Betrag, Datum, Lieferant, Vorschlag zum Buchen |

## F. Rechnung und Zahlung

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Angebot → Rechnung | ✓ | ✓ | ✓ | ✓ | Aus Auftrag/Bericht, mit Rechnungsreife-Prüfung |
| Abschlagsrechnung (pauschal/kumulativ) | ✓ | ✓ | ✓ | ✓ | Kumulativ mit VOB-Sicherheitseinbehalt |
| Schlussrechnung | ✓ | ✓ | ✓ | ✓ | Mit Abzug der Abschläge |
| Gutschrift/Storno | ✓ | ✓ | ✓ | ✓ | Mit Verknüpfung (`storno_von`), nicht nur Textvermerk |
| E-Rechnung ausstellen | ✓ (XRechnung/ZUGFeRD) | ✓ XRechnung + ZUGFeRD-PDF | ✓ | ~ (XRechnung selbst gebaut) | **ZUGFeRD (EN 16931) und XRechnung** mit gepflegter Bibliothek, KoSIT-geprüft |
| E-Rechnung empfangen | ✓ | ✓ | ✓ | ✓ | XML einlesen, prüfen, buchen |
| Lückenloser Nummernkreis | ✓ | ✓ | ✓ | ✓ | Auf der Datenbank vergeben, atomar, ohne Lücke |
| Unveränderbar nach Versand (GoBD) | ✓ | ✓ | ✓ | ✓ Trigger | Zusätzlich: Änderungshistorie unveränderbar, Export unverändert |
| Mahnwesen mit Stufen | ✓ | ✓ | ✓ | ✓ (2 Stufen, manuell) | Stufen, Zinsen, Gebühren, Automatik mit Freigabe |
| Offene Posten (Kunden/Lieferanten) | ✓ HERO Wallet | ✓ Rechnungsliste | ✓ | ~ | Kunden **und** Lieferanten, mit Zahldatum-Prognose |
| Zahlungserinnerung automatisch | ✓ | ✓ | ✓ | ✓ (manuell) | Zeitplan je Kunde, im Programm sichtbar, Mail optional |
| Zahlungsabgleich mit Bank | ✓ Wallet | – | ✓ Multibanking | ~ (CSV) | PSD2 über zugelassenen Anbieter, automatische Zuordnung |
| Bezahlcode/QR auf Rechnung | – | ✓ | – | ✗ | QR-Bezahlcode auf jeder Rechnung |

## G. Buchhaltung, Bank, Steuer, Lohn

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Belegerfassung mit OCR | – | ✓ Eingangsrechnungen | ✓ | ~ (XML) | Foto/Scan → Vorschlag → Freigabe |
| Belegarchiv GoBD-konform | – | ~ | ✓ | ~ `dokumente` | Unveränderbare Ablage, Index, Aufbewahrung, Export |
| Doppelte Buchhaltung (Soll/Haben) | – | – | ✓ | ✗ | Eigene Buchführung mit Kontenrahmen und Buchungsvorschlägen |
| Kontenrahmen SKR03/SKR04 | – | – | ~ (schmaler Rahmen, keine Kostenstellen) | ✗ | **Vollständiger** SKR03/SKR04 mit Kostenstellen – besser als Lexware Office |
| Einnahmen-Überschuss-Rechnung | – | – | ✓ | ~ (Ansätze) | EÜR automatisch aus Buchungen, mit Belegverweis |
| BWA | – | – | ✓ | ✗ | BWA monatlich, je Kostenstelle |
| Anlagenverzeichnis/Abschreibung | – | – | ✓ | ✗ | AfA automatisch, GWG, Restwerte |
| Kassenbuch | – | – | ✓ | ✓ `kasse` | GoBD-konform mit Storno, nie negativ |
| Umsatzsteuer-Voranmeldung an ELSTER | – | – | ✓ (ohne eigenes Zertifikat) | ~ (nur Auswertung) | Über ERiC übermitteln, mit Plausibilitätsprüfung (Registrierung nötig) |
| Zusammenfassende Meldung | – | – | ✓ | ✗ | Aus EU-Rechnungen erzeugt |
| DATEV-Export | ✓ | ✓ | ✓ | ✓ | Buchungsstapel und Rechnungsausgangsbuch, mit Steuerberater abgestimmt |
| Steuerberater-Zugang | ~ | ✓ | ✓ | ✗ | Lesezugang mit Zeitraum, ohne Passwortweitergabe |
| Bankanbindung (PSD2) | ✓ Wallet | – | ✓ | ✗ | Über finAPI/Tink/fino (Fremdlizenz), kein eigenes BaFin-Verfahren |
| Umsatz automatisch zuordnen | ✓ | – | ✓ | ✗ | Vorschlag mit Trefferwahrscheinlichkeit, Freigabe |
| Überweisungen | – | – | ✓ | ✗ | SEPA-Datei und über Anbieter auslösen |
| Lohn- und Gehaltsabrechnung | – | – | ✓ Lohn & Gehalt (ITSG) | ✗ | Erst nach ITSG-Systemprüfung; bis dahin Export an Steuerberater/Lohnbüro |
| Pflichtmeldungen SV (DEÜV) | – | – | ✓ | ✗ | Nur mit ITSG-Zertifikat (jährliche Qualitätssicherung) |
| ELStAM, Lohnsteuer-Anmeldung | – | – | ✓ | ✗ | IBAN/ELStAM-Abruf über zertifizierten Weg |
| Beitragsnachweise, Berufsgenossenschaft | – | – | ✓ | ✗ | Nach ITSG-Zulassung |
| Minijob-Zentrale | – | – | ✓ | ✗ | Nach ITSG-Zulassung |
| Reisekosten | – | – | ~ (über Partner) | ✗ | Eigene Lösung statt Partner |
| Digitale Personalakte/ Lohnzettel online | – | – | ✓ | ~ | Mitarbeiter sieht Abrechnungen im Portal |
| Baulohn | – | – | – („braucht spezielle Software“) | ✗ | Eigene Baulohn-Regeln – Chance zur Abgrenzung |

## H. Auswertung und Steuerung

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Dashboard | ✓ | ✓ | ✓ | ✓ | **Entscheidungsliste** statt Kachelwand: nur was heute Geld kostet |
| Morgenbericht | ~ | – | – | ✓ | Vorgelesen, mit Route und offenen Entscheidungen |
| Umsatz/Deckungsbeitrag je Auftrag | ✓ | ✓ Nachkalkulation | ✓ | ✓ | Deckungsbeitrag je Auftrag/Kunde/Gewerk/Mitarbeiter |
| Angebotsquote | – | – | – | ~ | Gewonnene/verlorene Angebote je Kanal und Preis |
| Auslastung | ✓ Plantafel | ✓ | – | ~ | Auslastung je Mitarbeiter und Kolonne |
| Liquiditätsvorschau | ✓ Wallet | – | ✓ | ✓ | 30/60/90 Tage **mit Kundenzahlverhalten**, nicht mit Frist |
| Kennzahlen mit Rechenweg | – | – | ~ | ✓ | Jede Zahl zeigt ihre Herkunft – Audit statt Blackbox |

## I. Grundlagen

| Funktion | HERO | plancraft | Lexware Office | Kundario heute | Kundario Ziel – so wird es besser |
|---|---|---|---|---|---|
| Mandantentrennung in der Datenbank | ✓ | ✓ | ✓ | ✓ RLS + Tests | Erzwungen, nicht nur in der Oberfläche |
| Rollen und Rechte | ✓ | ✓ (+ Mobile Teamleitung) | ✓ | ✓ (4 Rollen) | Bis auf Feldebene, + Hausverwaltung, Makler |
| Protokoll aller Änderungen | ✓ | ✓ (Zeitänderungen) | ✓ | ✓ `verlauf` | Revisionssicheres Protokoll, nicht änderbar |
| Vollständiger Datenexport | ✓ | ✓ | ✓ | ✓ (JSON) | CSV je Bereich + ZIP, jederzeit |
| Import aus HERO/plancraft/Lexware | – | – | – | ✗ | **„Umzug in einem Tag“**: Kunden, Artikel, offene Posten |
| PC und Handy gleichwertig | ✓ | ✓ | ✓ | ✓ | Eine Codebasis, responsiv, offline-fähig |
| Offline-Fähigkeit | ~ | ✓ | ~ | ✓ | Fotos/Unterschriften offline, Nachreichen automatisch |
| Server in der EU + AVV | ✓ | ✓ | ✓ | ✓ (Supabase, AVV automatisch) | Region und Anbieter im Vertrag benannt |
| Tests für kritische Funktionen | – | – | – | ✓ SQL-Tests, CI fehlt | CI bei jedem Push, E-Rechnung gegen KoSIT-Validator |
| Kundenportal ohne Konto | – | ~ Share-Link | ✓ | ✓ | Für Angebot, Rechnung, Auftrag, Mieter-Meldung |
| Eigene Kundenkommunikation (E-Mail) | ~ | ✓ eigener Account | ✓ | ✗ | Optional: eigener Versand, sonst E-Mail-Programm |

---

## Was das für das Ziel bedeutet

1. **HERO** deckt Handwerk breit ab (App, Plantafel, Aufmaß, Voice, Wallet, Copilot), hat aber **keine Buchhaltung, keine Lohnabrechnung, kein Lager über die Feature-Seite hinaus belegt** und keine Hausverwaltung/Mieter-Meldung. Genau dort setzt Kundario an.
2. **plancraft** ist der stärkste Handwerks-Kern (Dokumente, Kalkulation, Nachkalkulation, KI-Angebot, PORTA). Es hat nach meiner Recherche **kein Lager mit Beständen, kein vollwertiges Kundenportal, keinen Bankabgleich, keine Buchhaltung und keine Lohnabrechnung**.
3. **Lexware Office** ist der stärkste Finanzteil (Belege/OCR, Multibanking, Buchhaltung, EÜR, BWA, ELSTER, Anlagen, Lohn mit ITSG), hat aber **keinen Handwerksbetrieb**: keine Plantafel, kein Aufmaß, keine Baustellendokumentation, kein Lager. Einschränkung, die Kundario schlagen kann: **kein vollständiger Kontenrahmen, keine Kostenstellen** (Hilfe-Center vom 12.03.2026).
4. **Kundario heute** deckt den Handwerks-Kern und die Hausverwaltung bereits im Code ab (Anfragen, Angebote, Aufträge, Plantafel, Aufmaß, Berichte, Rechnungen, Zahlungen, Katalog, Lager, Fristen, Rollen, Portal). **Es fehlen:** Buchhaltung, Bankabgleich, ELSTER-Übermittlung, Lohn, vollwertiges E-Rechnung-Paket (ZUGFeRD/Validierung), Lager mit Scan/Wareneingang, Import aus den drei Programmen, KI-Aktionen im ganzen Programm.
5. **Die Lücke „alles in einem“ ist real:** Keiner der drei deckt Handwerk **und** Buchhaltung **und** Hausverwaltung ab. Das ist Kundarios Position – nicht „billiger als HERO“, sondern **ein Programm statt drei**.
