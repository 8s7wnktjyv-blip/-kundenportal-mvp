# Kundario einrichten (Supabase)

1. **Datenbank:** Supabase → SQL Editor → New query → Inhalt von `Kundario_Datenbank_einrichten.sql` einfügen → Run.
   Kann mehrfach ausgeführt werden.
2. **Anmelde-Links:** Authentication → URL Configuration
   - Site URL: `https://8s7wnktjyv-blip.github.io/-kundenportal-mvp/app/`
   - Redirect URLs: `https://8s7wnktjyv-blip.github.io/-kundenportal-mvp/app/**`
3. **E-Mail-Bestätigung:** Authentication → Sign In / Providers → Email → „Confirm email“ eingeschaltet lassen.
4. **Vor dem echten Start:** eigenen E-Mail-Versand (SMTP) hinterlegen (Authentication → Emails → SMTP Settings).
   Der eingebaute Versand von Supabase ist nur für Tests gedacht und auf wenige E-Mails pro Stunde begrenzt.
5. **Auftragsverarbeitung:** In Supabase unter Organization → Legal den Vertrag zur Auftragsverarbeitung (DPA) abschließen.

**★ Einfachster Weg für eine schon eingerichtete Datenbank – alle Updates auf einmal (Stand 29.11.2026):**
Supabase → SQL Editor → New query → den ganzen Inhalt von `Kundario_Update_Sammel_004_bis_012.sql` einfügen → Run.
Das ersetzt die einzelnen Updates 004 bis 012 unten. Es ist egal, welche davon schon gelaufen sind: Vorhandenes wird übersprungen, Daten bleiben erhalten, bei einem Fehler wird nichts geändert.

**★ Danach die neueren Pakete, in dieser Reihenfolge (jedes ist gefahrlos wiederholbar):**

| Datei | Was es bringt |
|---|---|
| `Kundario_Update_013.sql` | Edition Start/Pro, Zusatzmodule, Funktionsliste, Schnittstellen-Register, unveränderbares Änderungsprotokoll, Verfahrensdokumentation, Zahlungsprüfung, Nummernkreis je Rolle |
| `Kundario_Update_014.sql` | Die App fragt beim Anmelden, welche Funktionen freigeschaltet sind |
| `Kundario_Update_015.sql` | Rechnungsnummer vergibt die Datenbank; Storno und Korrekturrechnung |
| `Kundario_Update_016.sql` | Fristen-Service: Nachweise je Frist, Erledigen mit Wiedervorlage, Liste der fälligen Fristen |
| `Kundario_Update_017.sql` | Lager mit Bewegungen: Bestand ist die Summe aller Zu- und Abgänge |
| `Kundario_Update_018.sql` | Anfangsbestand und Bestandskorrektur werden als Bewegung gebucht – **nötig nach 017**, sonst scheitert die erste Entnahme an einem neuen Artikel |
| `Kundario_Update_019.sql` | EAN/GTIN am Lagerartikel, eindeutige Zuordnung je Betrieb und Wareneingang per Handykamera |

Die Dateien sind **exakte Kopien** der Migrationen in `supabase/migrations/`; die Prüfung im
CI vergleicht sie Byte für Byte. Wer es einfacher will: alle Dateien in **einer** Sitzung
nacheinander einfügen und ausführen.

Danach einmal (eigene E-Mail-Adresse einsetzen): `insert into public.betreiber(user_id) select id from auth.users where email = 'ihre@adresse.de' on conflict do nothing;` – erst dann sehen Sie den Partnerbereich.

Die einzelnen Updates (nur falls Sie sie lieber nacheinander ausführen):

**Update November 2026 (schon eingerichtete Datenbank):** SQL Editor → New query → Inhalt von `Kundario_Update_004.sql` einfügen → Run. Ergänzt Katalog, Vorlagen, Zeiterfassung, Wartungsverträge, Protokolle, Steuerfälle (§ 13b, § 19), Logo, Kundenlink sperren und Fehlerprotokoll. Vorhandene Daten bleiben erhalten.

**Update 005 (Lager, Ausgaben, Kontostand, Steuerberater-Export):** genauso mit `Kundario_Update_005.sql`.

**Update 006 (Eingangsrechnungen, Datanorm, Kalkulation im Katalog):** genauso mit `Kundario_Update_006.sql`.

**Update 007 (Kassenbuch, Umsatzsteuer, Stundensatz, Nachkalkulation, Wiedervorlage):** genauso mit `Kundario_Update_007.sql`. Bitte vor dem Veröffentlichen der neuen App-Version ausführen.

**Update 008 (Fristen-Service für Hausverwaltungen: Objekte, Anlagen, Fristen):** genauso mit `Kundario_Update_008.sql`. Bitte vor dem Veröffentlichen der neuen App-Version ausführen.

**Update 009 (Anfrage-Link je Betrieb für die eigene Website und für Beauftragungen durch Hausverwaltungen):** genauso mit `Kundario_Update_009.sql`. Erst Update 008, dann 009.

**Update 010 (Rechnungen als Entwurf an Lexware Office / sevDesk übergeben):** genauso mit `Kundario_Update_010.sql`. Danach die Server-Funktion veröffentlichen: im Terminal `supabase functions deploy rechnung-uebergeben`. Zum ersten Ausprobieren ohne echte Übergabe in Supabase → Edge Functions → Secrets `UEBERGABE_ATTRAPPE` = `1` setzen; mit Testkonten bei Lexware Office bzw. sevDesk wieder entfernen. Den API-Schlüssel trägt jeder Betrieb selbst in der App unter Einstellungen → Rechnungsprogramm ein.

**Update 011 (Partnerbereich):** genauso mit `Kundario_Update_011.sql`. Danach sich selbst als Betreiber eintragen (SQL Editor): `insert into public.betreiber(user_id) select id from auth.users where email = 'IHRE-ADRESSE';` – dann in der App unter Adresse `#/betreiber`.

Tests lokal: `PGHOST=… sh supabase/tests/lauf.sh` (Datenbank) und `node tools/e2e_app.js` und `node tools/e2e_ausbau.js` (App im Testmodus).

## Vorbereitet, braucht ein Konto (nicht eingerichtet)

Diese Punkte brauchen ein Konto oder einen Vertrag. Kundario hat dafür noch nichts abgeschlossen.

- **E-Mails direkt aus Kundario senden** (Angebote, Rechnungen, Erinnerungen): Heute öffnet Kundario das E-Mail-Programm des Nutzers. Fertig vorbereitet ist die Edge Function `supabase/functions/email-senden`. Sie arbeitet mit jedem Anbieter, der SMTP anbietet. Einschalten, wenn ein Anbieter mit Server in der EU und Auftragsverarbeitungsvertrag gewählt ist:
  1. Eigene Absender-Domain beim Anbieter bestätigen (SPF und DKIM).
  2. Supabase → Edge Functions → Secrets: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ABSENDER` eintragen.
  3. Funktion bereitstellen (Supabase CLI: `supabase functions deploy email-senden`).
  4. In `app/js/config.js` `emailVersand: true` setzen und veröffentlichen.
  Die Zugangsdaten des Anbieters stehen danach nur in Supabase, nie in der App. Klappt der Versand nicht, öffnet sich wie bisher das E-Mail-Programm.
  Dieselben SMTP-Daten gehören auch unter Authentication → Emails → SMTP Settings, damit Bestätigungs- und Passwort-Mails zuverlässig ankommen.
- **Bezahlung des Abos:** Zahlungsanbieter mit Konto auf den Betrieb Kundario. Erst nach Gewerbeanmeldung sinnvoll.
- **KI-Antworten im Assistenten:** vorbereitet in `supabase/functions/ki-assistent`. Braucht ein Konto bei einem KI-Anbieter mit Auftragsverarbeitungsvertrag. Secrets `KI_SCHLUESSEL` (optional `KI_MODELL`), Funktion bereitstellen, in `config.js` `kiAssistent: true`. Es wird nur die Frage gesendet, keine Kundendaten.
- **Bank, Großhändler, Google/Outlook-Kalender, DATEV Unternehmen online:** brauchen jeweils einen Vertrag oder Zugang beim Anbieter. Bis dahin: Kontoauszug als CSV einlesen, Bestellung per E-Mail oder Datei, Termine als Kalenderdatei, Export als Datei.
- **Supabase Pro:** Für den Echtbetrieb mit zahlenden Kunden (tägliche Sicherungen, kein Pausieren bei Inaktivität). Kostenpflichtig, Preis bitte auf supabase.com/pricing prüfen.

**Update 012 (Kündigung und Löschung beantragen):** genauso mit `Kundario_Update_012.sql` (ist im Sammel-Update enthalten).

**Löschanträge bearbeiten (Betreiber):** In der App unter Partnerbereich → Verträge steht „Löschung beantragt am …“.
Frühestens 30 Tage danach und erst nach Ende des Vertrags endgültig löschen. Der Betrieb hat vorher „Daten herunterladen“ angeboten bekommen;
die gesetzliche Aufbewahrung seiner Rechnungen ist Sache des Betriebs. Die endgültige Löschung bitte zusammen mit Claude durchführen
(festgeschriebene Rechnungen sind gegen Löschen gesperrt – das muss bewusst und einmalig aufgehoben werden).

---

## Keine Bestätigungs-Mail / „ich kann mich nicht anmelden“

Die Anmeldung braucht eine Bestätigung per E-Mail. Ohne eigenen E-Mail-Anbieter ist der eingebaute Versand von Supabase **stark begrenzt (2 E-Mails pro Stunde)** – und Mails landen oft im Spam. Prüfen in dieser Reihenfolge:

1. **Spam-Ordner** und „Alle Mails" prüfen.
2. **Zwei Mails pro Stunde:** Mehr geht ohne eigenen Anbieter nicht. In der App auf **„E-Mail erneut senden"** tippen (Anmeldeseite → *E-Mail erneut senden*), dann warten.
3. **URL Configuration:** Authentication → URL Configuration
   - Site URL: `https://8s7wnktjyv-blip.github.io/-kundenportal-mvp/app/`
   - Redirect URLs: `https://8s7wnktjyv-blip.github.io/-kundenportal-mvp/app/**`
   Fehlt das, führt der Link in der E-Mail ins Leere.
4. **Für Tests ohne E-Mail:** Authentication → Sign In / Providers → Email → **„Confirm email" ausschalten**. Dann klappt die Anmeldung sofort nach dem Anlegen. **Für echte Kunden muss es wieder eingeschaltet sein** – dann mit eigenem SMTP (Schritt 4 oben).
5. **Ohne Server testen:** `…/app/?testmodus` – die App läuft dann nur in diesem Browser, ohne Konto und ohne E-Mail. Gut zum Ausprobieren, nicht für echte Daten.
6. **Kommt „Neue Konten sind abgeschaltet":** Authentication → Sign In / Providers → Email → „Allow new users to sign up" einschalten.
7. **Nach der Anmeldung „Betrieb anlegen" schlägt fehl:** Die Tabellen fehlen. Dann die SQL-Dateien aus `supabase/` einspielen (Schritt 1 oben).


## Bestehenden Benutzer bestätigen (wenn die Mail nicht ankam)

Das Konto ist dann schon angelegt, aber „unbestätigt" – Supabase lässt es nicht hinein.

1. Supabase → **Authentication → Users**.
2. In die Suche die E-Mail-Adresse eingeben.
3. Rechts in der Zeile auf das Menü **⋮** tippen → **„Confirm email"** (je nach Ansicht „Confirm user").
4. Danach in der App mit E-Mail und Passwort anmelden.

**Wenn das Passwort nicht mehr bekannt ist** („Passwort vergessen" braucht E-Mail):

1. **Authentication → Sign In / Providers → Email → „Confirm email" ausschalten** (nur für Tests).
2. **Authentication → Users** → beim Benutzer **⋮ → „Delete user"**.
3. In der App **„Konto anlegen"** mit derselben Adresse und neuem Passwort – jetzt ohne Bestätigung.
4. Vor echten Kunden „Confirm email" wieder einschalten und einen eigenen Mail-Anbieter (SMTP) hinterlegen, sonst kommen wieder keine Mails an (2 pro Stunde).

**Ohne Konto und ohne Server testen:** `…/app/?testmodus` – alles nur in diesem Browser.
