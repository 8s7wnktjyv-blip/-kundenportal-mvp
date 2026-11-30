-- Modul I „Grundlagen“: Editionen, Funktions-Flags, Änderungsprotokoll, Zahlungen,
-- Nummernkreis, Rollen. Jede fehlgeschlagene Prüfung bricht mit Fehler ab.
-- Prüfungen zählen nur auf die eigenen Testdatensätze, weil frühere Tests
-- ebenfalls Daten ändern.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);
-- Betreiber muss als Nutzer in auth.users existieren (Fremdschlüssel)
insert into auth.users(id, email) values ('55555555-5555-5555-5555-555555555555', 'betreiber@kundario.test') on conflict do nothing;
insert into public.betreiber(user_id) values ('55555555-5555-5555-5555-555555555555') on conflict do nothing;

-- ---------- 1. Neue Spalten haben sinnvolle Vorgaben ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef((select edition from public.betriebe where id = current_setting('test.a')::uuid) = 'pro', 'Betrieb steht in Edition Pro');
select pg_temp.pruef((select art from public.betriebe where id = current_setting('test.a')::uuid) = 'handwerk', 'Art ist handwerk');
select pg_temp.pruef((select modul from public.betriebe where id = current_setting('test.a')::uuid) = '{}'::text[], 'Keine Zusatzmodule voreingestellt');

-- ---------- 2. Der Kunde kann sich nicht selbst hochstufen ----------
do $$ declare ok boolean := false; begin
  begin update public.betriebe set edition = 'start' where id = current_setting('test.a')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Geschäftsführung kann die Edition nicht selbst ändern');
  ok := false;
  begin update public.betriebe set modul = '{hausverwaltung}' where id = current_setting('test.a')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Geschäftsführung kann Zusatzmodule nicht selbst freischalten');
end $$;

-- ---------- 3. Funktions-Flags ----------
select pg_temp.pruef(public.hat_funktion(current_setting('test.a')::uuid, 'plantafel'), 'Pro: Plantafel frei');
select pg_temp.pruef(public.hat_funktion(current_setting('test.a')::uuid, 'kunden'), 'Grundfunktion Kunden immer frei');
select pg_temp.pruef(not public.hat_funktion(current_setting('test.a')::uuid, 'hausverwaltung'), 'Zusatzmodul ohne Kauf gesperrt');
select pg_temp.pruef(not public.hat_funktion(current_setting('test.a')::uuid, 'gibtsnicht'), 'Unbekannte Funktion ist gesperrt');
select pg_temp.pruef(not public.hat_funktion(gen_random_uuid(), 'kunden'), 'Unbekannter Betrieb hat nichts frei');

-- ---------- 4. Nur Kundario (Betreiber) stellt Edition und Module um ----------
select pg_temp.als('55555555-5555-5555-5555-555555555555');
select public.edition_setzen(current_setting('test.a')::uuid, 'start', '{hausverwaltung}');
select pg_temp.pruef(not public.hat_funktion(current_setting('test.a')::uuid, 'plantafel'), 'Start: Plantafel gesperrt');
select pg_temp.pruef(public.hat_funktion(current_setting('test.a')::uuid, 'kunden'), 'Start: Kunden bleiben frei');
select pg_temp.pruef(public.hat_funktion(current_setting('test.a')::uuid, 'hausverwaltung'), 'Gekauftes Modul ist frei');
do $$ declare ok boolean := false; begin
  begin perform public.edition_setzen(current_setting('test.a')::uuid, 'gold', '{}'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Unbekannte Edition wird abgelehnt');
  ok := false;
  begin perform public.edition_setzen(current_setting('test.a')::uuid, 'pro', '{erfunden}'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Unbekanntes Zusatzmodul wird abgelehnt');
end $$;
select public.edition_setzen(current_setting('test.a')::uuid, 'pro', '{}');
select pg_temp.pruef(public.hat_funktion(current_setting('test.a')::uuid, 'plantafel'), 'Zurück auf Pro: Plantafel wieder frei');

-- ---------- 5. Schnittstellen-Register ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into integrationen(betrieb_id, anbieter, art) values (current_setting('test.a')::uuid, 'lexware', 'schnittstelle');
select pg_temp.pruef((select count(*) from integrationen where betrieb_id = current_setting('test.a')::uuid) = 1, 'Geschäftsführung pflegt eine Verbindung');
select pg_temp.als('22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) from integrationen) = 1, 'Montagekraft sieht die Verbindungen');
do $$ declare ok boolean := false; begin
  begin insert into public.integrationen(betrieb_id, anbieter) select betrieb_id, 'sevdesk' from public.mitglieder where user_id = auth.uid(); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft legt keine Verbindung an');
end $$;
select pg_temp.als('33333333-3333-3333-3333-333333333333');
select pg_temp.pruef((select count(*) from integrationen) = 0, 'Fremder Betrieb sieht keine Verbindungen');

-- ---------- 6. Änderungsprotokoll (nur der eigene Testdatensatz) ----------
select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into kunden(betrieb_id, name) values (current_setting('test.b')::uuid, 'Protokoll Kunde');
update kunden set telefon = '09131 1234' where name = 'Protokoll Kunde';
select set_config('test.k', (select id::text from kunden where name = 'Protokoll Kunde'), false);
select pg_temp.pruef((select count(*) from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'neu' and datensatz_id = current_setting('test.k')::uuid) = 1,
                 'Neuanlage wird protokolliert');
select pg_temp.pruef((select count(*) from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) = 1,
                 'Änderung wird protokolliert');
select pg_temp.pruef((select nachher ->> 'telefon' from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) = '09131 1234'
                 and (select vorher ->> 'telefon' from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) is null,
                 'Protokoll hält alten und neuen Wert');
select pg_temp.pruef((select nachher from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) ? 'telefon'
                 and not ((select nachher from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) ? 'name'),
                 'Nur geänderte Felder werden protokolliert');
select pg_temp.pruef((select user_id from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) = '33333333-3333-3333-3333-333333333333'::uuid,
                 'Protokoll hält den Absender fest');
update kunden set telefon = '09131 1234' where name = 'Protokoll Kunde';
select pg_temp.pruef((select count(*) from aenderungsprotokoll where tabelle = 'kunden' and aktion = 'aendern' and datensatz_id = current_setting('test.k')::uuid) = 1,
                 'Unveränderte Speicherung erzeugt keinen Eintrag');
reset role;
do $$ declare ok boolean := false; begin
  begin update public.aenderungsprotokoll set aktion = 'neu'; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Protokoll ist unveränderbar');
  ok := false;
  begin delete from public.aenderungsprotokoll; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Protokoll ist nicht löschbar');
end $$;

-- ---------- 7. Zahlung nie über dem Rechnungsbetrag ----------
select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into rechnungen(betrieb_id, nr, status, netto, brutto) values (current_setting('test.b')::uuid, 'RE-2026-9001', 'gestellt', 100, 119);
select set_config('test.r', (select id::text from rechnungen where nr = 'RE-2026-9001'), false);
do $$ declare ok boolean := false; begin
  begin insert into public.zahlungen(betrieb_id, rechnung_id, betrag) values (current_setting('test.b')::uuid, current_setting('test.r')::uuid, 200); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Zahlung über dem Rechnungsbetrag wird abgelehnt');
end $$;
insert into zahlungen(betrieb_id, rechnung_id, betrag) values (current_setting('test.b')::uuid, current_setting('test.r')::uuid, 100);
select pg_temp.pruef((select count(*) from zahlungen where rechnung_id = current_setting('test.r')::uuid) = 1, 'Teilzahlung wird gebucht');
do $$ declare ok boolean := false; begin
  begin insert into public.zahlungen(betrieb_id, rechnung_id, betrag) values (current_setting('test.b')::uuid, current_setting('test.r')::uuid, 30); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Restbetrag darf nicht überschritten werden');
end $$;
insert into zahlungen(betrieb_id, rechnung_id, betrag) values (current_setting('test.b')::uuid, current_setting('test.r')::uuid, 19);
select pg_temp.pruef((select sum(betrag) from zahlungen where rechnung_id = current_setting('test.r')::uuid) = 119, 'Vollzahlung bis zum Rechnungsbetrag möglich');
select pg_temp.als('11111111-1111-1111-1111-111111111111');
do $$ declare ok boolean := false; begin
  begin insert into public.zahlungen(betrieb_id, rechnung_id, betrag) values (current_setting('test.a')::uuid, current_setting('test.r')::uuid, 1); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Zahlung auf eine fremde Rechnung wird abgelehnt');
end $$;

-- ---------- 8. Nummernkreis richtet sich nach der Rolle ----------
select pg_temp.als('22222222-2222-2222-2222-222222222222');
do $$ declare ok boolean := false; begin
  begin perform public.naechste_nr((select betrieb_id from public.mitglieder where user_id = auth.uid()), 'AN'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft bekommt keine Angebotsnummer');
  ok := false;
  begin perform public.naechste_nr((select betrieb_id from public.mitglieder where user_id = auth.uid()), 'RE'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft bekommt keine Rechnungsnummer');
end $$;
select pg_temp.pruef(public.naechste_nr((select betrieb_id from public.mitglieder where user_id = auth.uid()), 'RB') like 'RB-%', 'Montagekraft bekommt eine Regiebericht-Nummer');
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(public.naechste_nr(current_setting('test.a')::uuid, 'AN') like 'AN-____-%', 'Geschäftsführung bekommt eine Angebotsnummer');

-- ---------- 9. Kunden legt der Vertrieb an, nicht die Montagekraft ----------
select pg_temp.als('22222222-2222-2222-2222-222222222222');
do $$ declare ok boolean := false; begin
  begin insert into public.kunden(betrieb_id, name) select betrieb_id, 'Vom Monteur' from public.mitglieder where user_id = auth.uid(); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft legt keinen Kunden an');
end $$;
select pg_temp.pruef((select count(*) from kunden where name = 'Vom Monteur') = 0, 'Kein Kunde „Vom Monteur“ angelegt');

-- ---------- 10. Verfahrensdokumentation ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef((select count(*) from verfahrensdoku) >= 1, 'Verfahrensdokumentation ist lesbar');
select pg_temp.pruef((select inhalt from verfahrensdoku where betrieb_id is null and version = '1.0') like '%[PRÜFEN%',
                 'Entwurf ist als prüfpflichtig gekennzeichnet');
do $$ declare ok boolean := false; begin
  begin insert into public.verfahrensdoku(version, titel, inhalt) values ('9.9', 'Falsch', 'Falsch'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Nutzer ändern die Verfahrensdokumentation nicht selbst');
end $$;

reset role;
select 'GRUNDLAGEN BESTANDEN' as ergebnis;
