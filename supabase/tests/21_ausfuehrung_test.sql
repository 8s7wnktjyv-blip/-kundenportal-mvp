-- Punkt 6: Baustellentagebuch, Mängel, Kolonnen und Arbeitszeit.
-- Alle Nutzernamen und Inhalte sind synthetische CI-Testdaten.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if;
  raise notice 'OK %', was;
end $$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);

-- Wochenziel: Default, Geschäftsführung darf ändern, Grenze 0–60 Stunden.
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef((select wochenstunden_soll = 40 from public.mitglieder where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222'), 'Wochenziel hat den Vorgabewert 40 Stunden');
update public.mitglieder set wochenstunden_soll = 36.5 where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222';
select pg_temp.pruef((select wochenstunden_soll = 36.5 from public.mitglieder where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222'), 'Geschäftsführung kann ein Wochenziel mit Viertelstunden setzen');
do $$ declare ok boolean := false; begin
  begin update public.mitglieder set wochenstunden_soll = 60.25 where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222';
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Wochenziel über 60 Stunden wird abgelehnt');
end $$;

-- Fahrzeit wird getrennt gespeichert; eine Montagekraft kann nur eigene Zeit buchen.
select pg_temp.als('22222222-2222-2222-2222-222222222222');
insert into public.zeiten(betrieb_id, user_id, beginn, ende, art)
values (current_setting('test.a')::uuid, auth.uid(), now() - interval '2 hours', now(), 'fahrt') returning id as zeit_id \gset
select set_config('test.zeit_id', :'zeit_id', false);
select pg_temp.pruef((select art = 'fahrt' from public.zeiten where id = current_setting('test.zeit_id')::uuid), 'Fahrzeit bleibt als eigene Zeitart gespeichert');
do $$ declare ok boolean := false; begin
  begin insert into public.zeiten(betrieb_id, user_id, beginn)
    values (current_setting('test.a')::uuid, '11111111-1111-1111-1111-111111111111', now());
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft kann keine Zeit für andere Mitarbeiter buchen');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.zeiten(betrieb_id, user_id, beginn, art)
    values (current_setting('test.a')::uuid, auth.uid(), now(), 'unbekannt');
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Unbekannte Zeitart wird abgelehnt');
end $$;

-- Bautagesbericht und Kolonnen unter Betrieb A; Vergleichsdatensätze unter Betrieb B.
select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into public.auftraege(betrieb_id, nr, titel)
values (current_setting('test.b')::uuid, 'AU-TEST-020-B', 'Synthetischer Fremdauftrag') returning id as auftrag_b \gset
select set_config('test.auftrag_b', :'auftrag_b', false);
insert into public.berichte(betrieb_id, nr, taetigkeit)
values (current_setting('test.b')::uuid, 'RB-TEST-020-B', 'Synthetischer Fremdbericht') returning id as bericht_b \gset
select set_config('test.bericht_b', :'bericht_b', false);
insert into public.kolonnen(betrieb_id, name) values (current_setting('test.b')::uuid, 'Testkolonne B') returning id as kolonne_b \gset
select set_config('test.kolonne_b', :'kolonne_b', false);

select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into public.auftraege(betrieb_id, nr, titel)
values (current_setting('test.a')::uuid, 'AU-TEST-020-A', 'Synthetischer Testauftrag') returning id as auftrag_a \gset
select set_config('test.auftrag_a', :'auftrag_a', false);
insert into public.berichte(betrieb_id, nr, auftrag_id, datum, mitarbeiter, mitarbeiter_name, stunden, taetigkeit, art, wetter, temperatur, anwesende, arbeitsstunden, behinderungen, lieferungen)
values (current_setting('test.a')::uuid, 'RB-TEST-020-A', current_setting('test.auftrag_a')::uuid, current_date, auth.uid(), 'Test GF', 0, 'Synthetische Arbeiten', 'bautag', 'trocken', 12.5, array['22222222-2222-2222-2222-222222222222'::uuid], 7.5, 'Keine', 'Keine') returning id as bericht_a \gset
select set_config('test.bericht_a', :'bericht_a', false);
select pg_temp.pruef((select art = 'bautag' and arbeitsstunden = 7.5 and wetter = 'trocken' and temperatur = 12.5 and array_length(anwesende, 1) = 1 from public.berichte where id = current_setting('test.bericht_a')::uuid), 'Bautagesbericht speichert Wetter, Team und Tagesstunden');
insert into public.kolonnen(betrieb_id, name) values (current_setting('test.a')::uuid, 'Testkolonne A') returning id as kolonne_a \gset
select set_config('test.kolonne_a', :'kolonne_a', false);
insert into public.kolonnen_mitglieder(betrieb_id, kolonne_id, user_id)
values (current_setting('test.a')::uuid, current_setting('test.kolonne_a')::uuid, '22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) = 1 from public.kolonnen_mitglieder where kolonne_id = current_setting('test.kolonne_a')::uuid), 'Kolonne erhält ein eigenes Mitglied');
insert into public.termine(betrieb_id, titel, beginn, kolonne_id)
values (current_setting('test.a')::uuid, 'Synthetischer Kolonnentermin', now(), current_setting('test.kolonne_a')::uuid) returning id as termin_a \gset
select set_config('test.termin_a', :'termin_a', false);
insert into public.maengel(betrieb_id, auftrag_id, bericht_id, titel, beschreibung, erstellt_von)
values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid, current_setting('test.bericht_a')::uuid, 'Synthetischer Mangel', 'Nur Testdaten.', auth.uid()) returning id as mangel_a \gset
select set_config('test.mangel_a', :'mangel_a', false);
select pg_temp.pruef((select status = 'offen' and auftrag_id = current_setting('test.auftrag_a')::uuid and bericht_id = current_setting('test.bericht_a')::uuid from public.maengel where id = current_setting('test.mangel_a')::uuid), 'Mangel wird mit Auftrag und Bautagesbericht verknüpft');
do $$ declare ok boolean := false; begin
  begin insert into public.maengel(betrieb_id, auftrag_id, titel, beschreibung)
    values (current_setting('test.a')::uuid, current_setting('test.auftrag_b')::uuid, 'Fremdauftrag', 'Darf nicht verknüpft werden');
  exception when foreign_key_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Mangel kann nicht auf Auftrag eines anderen Betriebs verweisen');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.maengel(betrieb_id, bericht_id, titel, beschreibung)
    values (current_setting('test.a')::uuid, current_setting('test.bericht_b')::uuid, 'Fremdbericht', 'Darf nicht verknüpft werden');
  exception when foreign_key_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Mangel kann nicht auf Bericht eines anderen Betriebs verweisen');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.kolonnen_mitglieder(betrieb_id, kolonne_id, user_id)
    values (current_setting('test.a')::uuid, current_setting('test.kolonne_a')::uuid, '33333333-3333-3333-3333-333333333333');
  exception when foreign_key_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Kolonne kann kein Mitglied aus einem anderen Betrieb aufnehmen');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.termine(betrieb_id, titel, beginn, kolonne_id)
    values (current_setting('test.a')::uuid, 'Fremde Kolonne', now(), current_setting('test.kolonne_b')::uuid);
  exception when foreign_key_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Termin kann keine Kolonne eines anderen Betriebs verwenden');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.maengel(betrieb_id, titel, beschreibung, status)
    values (current_setting('test.a')::uuid, 'Ungültiger Status', 'Test', 'geschlossen');
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Unbekannter Mangelstatus wird abgelehnt');
end $$;

-- Montagekräfte lesen und bearbeiten Mängel, verwalten aber keine Kolonnen und löschen keine Mängel.
select pg_temp.als('22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) = 1 from public.kolonnen where id = current_setting('test.kolonne_a')::uuid), 'Teammitglied kann die eigene Kolonne lesen');
select pg_temp.pruef((select count(*) = 1 from public.maengel where id = current_setting('test.mangel_a')::uuid), 'Teammitglied kann den eigenen Betriebsmangel lesen');
update public.maengel set status = 'in_arbeit' where id = current_setting('test.mangel_a')::uuid;
select pg_temp.pruef((select status = 'in_arbeit' from public.maengel where id = current_setting('test.mangel_a')::uuid), 'Teammitglied kann Mangelstatus aktualisieren');
delete from public.maengel where id = current_setting('test.mangel_a')::uuid;
select pg_temp.pruef((select count(*) = 1 from public.maengel where id = current_setting('test.mangel_a')::uuid), 'Teammitglied kann Mängel nicht löschen');
do $$ declare ok boolean := false; begin
  begin insert into public.kolonnen(betrieb_id, name) values (current_setting('test.a')::uuid, 'Nicht erlaubt');
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft kann keine Kolonnen verwalten');
end $$;

select pg_temp.als('33333333-3333-3333-3333-333333333333');
select pg_temp.pruef((select count(*) = 0 from public.maengel where id = current_setting('test.mangel_a')::uuid), 'Anderer Betrieb kann den Mangel nicht lesen');
select pg_temp.pruef((select count(*) = 0 from public.kolonnen where id = current_setting('test.kolonne_a')::uuid), 'Anderer Betrieb kann die Kolonne nicht lesen');

reset role;
delete from public.maengel where id = current_setting('test.mangel_a')::uuid;
delete from public.termine where id = current_setting('test.termin_a')::uuid;
delete from public.zeiten where id = current_setting('test.zeit_id')::uuid;
delete from public.kolonnen where id in (current_setting('test.kolonne_a')::uuid, current_setting('test.kolonne_b')::uuid);
delete from public.berichte where id in (current_setting('test.bericht_a')::uuid, current_setting('test.bericht_b')::uuid);
delete from public.auftraege where id in (current_setting('test.auftrag_a')::uuid, current_setting('test.auftrag_b')::uuid);
update public.mitglieder set wochenstunden_soll = 40 where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222';
select 'AUSFÜHRUNG BESTANDEN' as ergebnis;
