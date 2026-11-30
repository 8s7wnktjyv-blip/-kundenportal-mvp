-- Modul D Teil 1: Fristen-Service – Nachweise, Erledigen, Wiedervorlage.
-- Jede fehlgeschlagene Prüfung bricht mit Fehler ab.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);

-- ---------- Vorbereitung: Verwaltung B mit Objekt und Frist ----------
select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into objekte(betrieb_id, name, strasse, plz, ort, einheiten)
values (current_setting('test.b')::uuid, 'Fristenstraße 7', 'Fristenstraße 7', '90402', 'Nürnberg', 8);
select set_config('test.o', (select id::text from objekte where name = 'Fristenstraße 7'), false);
insert into anlagen(betrieb_id, objekt_id, art, bezeichnung, einbau_jahr)
values (current_setting('test.b')::uuid, current_setting('test.o')::uuid, 'heizkessel', 'Gaskessel', 2005);
select set_config('test.an', (select id::text from anlagen where bezeichnung = 'Gaskessel'), false);
insert into fristen(betrieb_id, objekt_id, anlage_id, titel, grundlage, faellig, intervall_monate, fachbetrieb)
values (current_setting('test.b')::uuid, current_setting('test.o')::uuid, current_setting('test.an')::uuid,
        'Heizungsprüfung § 60b GEG', '60b', current_date + 10, 24, 'SHK Meisterbetrieb');
select set_config('test.f', (select id::text from fristen where titel = 'Heizungsprüfung § 60b GEG'), false);

-- ---------- 1. Fällige Fristen ----------
select pg_temp.pruef(jsonb_array_length(public.fristen_faellig(30)) = 1, 'Fällige Frist erscheint in 30 Tagen');
select pg_temp.pruef(jsonb_array_length(public.fristen_faellig(5)) = 0, 'In 5 Tagen ist sie noch nicht fällig');
select pg_temp.pruef((public.fristen_faellig(30) -> 0 ->> 'objekt') = 'Fristenstraße 7', 'Frist zeigt das Objekt');
select pg_temp.pruef((public.fristen_faellig(30) -> 0 ->> 'adresse') like '%90402%', 'Frist zeigt die Adresse');
select pg_temp.pruef((public.fristen_faellig(30) -> 0 ->> 'ueberfaellig') = 'false', 'Frist ist noch nicht überfällig');

-- ---------- 2. Fremder Betrieb sieht die Frist nicht ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(public.fristen_faellig(365) = '[]'::jsonb, 'Fremder Betrieb sieht keine fremden Fristen');
do $$ declare ok boolean := false; begin
  begin perform public.frist_erledigen(current_setting('test.f')::uuid, current_date, null); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Fremder Betrieb kann die Frist nicht erledigen');
end $$;

-- ---------- 3. Nachweis muss zum Betrieb gehören ----------
select pg_temp.als('22222222-2222-2222-2222-222222222222');
do $$ declare ok boolean := false; begin
  begin insert into public.frist_nachweise(betrieb_id, frist_id, name, pfad)
        values (current_setting('test.a')::uuid, current_setting('test.f')::uuid, 'falsch.pdf', 'x/falsch.pdf'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Nachweis mit fremdem Betrieb wird abgelehnt');
end $$;

select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into frist_nachweise(betrieb_id, frist_id, name, pfad, typ)
values (current_setting('test.b')::uuid, current_setting('test.f')::uuid, 'Prüfbericht.pdf', 'b/Prüfbericht.pdf', 'application/pdf');
select pg_temp.pruef((select count(*) from frist_nachweise) = 1, 'Nachweis wird abgelegt');
select pg_temp.pruef((select hochgeladen_von from frist_nachweise) = '33333333-3333-3333-3333-333333333333'::uuid, 'Absender des Nachweises kommt aus der Anmeldung');
select set_config('test.n', (select id::text from frist_nachweise), false);

-- ---------- 4. Erledigen legt die nächste Frist an ----------
select public.frist_erledigen(current_setting('test.f')::uuid, current_date, 'Prüfbericht liegt vor') as e \gset
select set_config('test.f2', (:'e'::jsonb ->> 'naechste'), false);
select pg_temp.pruef((select status from fristen where id = current_setting('test.f')::uuid) = 'erledigt', 'Frist steht auf erledigt');
select pg_temp.pruef((select erledigt_am from fristen where id = current_setting('test.f')::uuid) = current_date, 'Erledigt-Datum ist gespeichert');
select pg_temp.pruef((select nachweis from fristen where id = current_setting('test.f')::uuid) = 'Prüfbericht liegt vor', 'Nachweisvermerk ist gespeichert');
select pg_temp.pruef(current_setting('test.f2') is not null, 'Nächste Frist wurde angelegt');
select pg_temp.pruef((select status from fristen where id = current_setting('test.f2')::uuid) = 'offen', 'Nächste Frist ist offen');
select pg_temp.pruef((select faellig from fristen where id = current_setting('test.f2')::uuid) > (current_date + 300), 'Nächste Frist liegt zwei Jahre später');
select pg_temp.pruef((select intervall_monate from fristen where id = current_setting('test.f2')::uuid) = 24, 'Intervall wird übernommen');
select pg_temp.pruef((select anlage_id from fristen where id = current_setting('test.f2')::uuid) = current_setting('test.an')::uuid, 'Nächste Frist hängt an derselben Anlage');
select pg_temp.pruef(jsonb_array_length(public.fristen_faellig(365)) = 0, 'Erledigte Frist ist nicht mehr in der Liste');
select pg_temp.pruef(jsonb_array_length(public.fristen_faellig(800)) = 1, 'Die Wiedervorlage erscheint im langen Zeitfenster');
do $$ declare ok boolean := false; begin
  begin perform public.frist_erledigen(current_setting('test.f')::uuid, current_date, null); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Eine Frist lässt sich nur einmal erledigen');
end $$;

-- ---------- 5. Frist ohne Intervall erzeugt keine Wiedervorlage ----------
insert into fristen(betrieb_id, objekt_id, titel, grundlage, faellig)
values (current_setting('test.b')::uuid, current_setting('test.o')::uuid, 'Feuerstättenschau', 'eigen', current_date + 5);
select set_config('test.f3', (select id::text from fristen where titel = 'Feuerstättenschau'), false);
select public.frist_erledigen(current_setting('test.f3')::uuid, current_date, null) as e3 \gset
select pg_temp.pruef((:'e3'::jsonb ->> 'naechste') is null, 'Ohne Intervall entsteht keine neue Frist');

-- ---------- 6. Status und Datum dürfen nicht widersprechen ----------
do $$ declare ok boolean := false; begin
  begin update public.fristen set status = 'offen' where id = current_setting('test.f3')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Offene Frist darf kein Erledigt-Datum haben');
end $$;
insert into fristen(betrieb_id, objekt_id, titel, grundlage, faellig, status, erledigt_am)
values (current_setting('test.b')::uuid, current_setting('test.o')::uuid, 'Ohne Datum erledigt', 'eigen', current_date, 'erledigt', null);
select pg_temp.pruef((select erledigt_am from fristen where titel = 'Ohne Datum erledigt') = current_date, 'Erledigt ohne Datum bekommt das heutige Datum');

-- ---------- 7. Montagekraft eines anderen Betriebs sieht keine Nachweise ----------
select pg_temp.als('22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) from frist_nachweise) = 0, 'Montagekraft eines anderen Betriebs sieht keine Nachweise');

-- ---------- 8. Aufräumen ----------
-- Spätere Prüfdateien (70_fristen_test.sql) erwarten beim Betrieb B genau eine
-- Frist. Deshalb die hier angelegten Objekte wieder entfernen; Anlagen, Fristen
-- und Nachweise hängen per Fremdschlüssel daran.
select pg_temp.als('33333333-3333-3333-3333-333333333333');
delete from objekte where name = 'Fristenstraße 7';
select pg_temp.pruef((select count(*) from frist_nachweise) = 0, 'Objekte löschen entfernt auch die Nachweise');
select pg_temp.pruef((select count(*) from fristen) = 0, 'Objekte löschen entfernt auch die Fristen');

reset role;
select 'FRISTEN-SERVICE BESTANDEN' as ergebnis;
