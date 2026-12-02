# Begriffe – Kundario

Stand: 04.12.2026 · gilt für App, Kundenportal und Website.

Ein Ding hat einen Namen. Steht auf zwei Seiten etwas anderes, sucht der Kunde den
Unterschied. Darum diese Liste: links das Wort, das Kundario benutzt, rechts was
nicht mehr vorkommt. Die Prüfung `tools/e2e_bereiche.js` liest alle Seitentexte der
App und meldet jedes verbotene Wort.

| Immer so | Nie so | Wo |
|---|---|---|
| Anfrage erfassen | Anfrage erstellen, Anfrage anlegen | Anfragen |
| Angebot anlegen | Angebot erstellen, Angebot aufsetzen | Anfragen, Angebote |
| Angebot senden | Angebot versenden, Angebot rausschicken | Angebote |
| Auftrag anlegen | Auftrag erstellen, Auftrag erzeugen | Angebote, Aufträge |
| Rechnung stellen | Rechnung erstellen, Rechnung abschließen, Rechnung schreiben | Aufträge, Rechnungen |
| Rechnung senden | Rechnung verschicken | Rechnungen |
| Nachfassen | Nachhaken, Follow-up | Nachfassen |
| Aufmaß | Ausmaß, Vermessung (als Menüpunkt) | Aufmaß |
| Material anfordern | Material bestellen (als Knopf in der App) | Material |
| Kunde anlegen | Kunde erstellen, Kunde hinzufügen | Kunden, Anfragen |
| Mitarbeiter einladen | Nutzer hinzufügen, Benutzer anlegen | Team |
| Zeiten erfassen | Stunden aufschreiben | Zeiten |
| Lager | Warenwirtschaft, Bestandsführung | Lager |
| Hausverwaltung | Verwalter, HV (im Text) | Überall |

## Hauptknopf (Regel Ü5)

Jede Ansicht hat **einen** hervorgehobenen Knopf (`.btn-signal`) oben oder im Inhalt;
alles andere ist ruhig (`.btn-outline`) oder steht unter „Mehr …“. Formulare haben
ihren Speicherknopf, Karten und Zeilen (z. B. je Frist) ihren eigenen Hauptknopf –
deshalb prüft der Test je Ansicht Kopfzeile und Inhalt getrennt (höchstens einer oben,
höchstens einer im Inhalt außerhalb von Formularen, Karten und Listen).

## „So geht's“ (Regel Ü6)

Der Hilfe-Knopf erscheint nur beim **ersten** Besuch einer Ansicht. Danach ist er
ausgeblendet; in Einstellungen → Bereiche lässt sich das für das Gerät abschalten.
Die Hilfe selbst bleibt über das Menü „So geht's“ immer erreichbar.
