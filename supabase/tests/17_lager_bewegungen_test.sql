-- Modul E Teil 1: Lager mit Bewegungen – Bestand ist die Summe der Bewegungen.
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

-- ---------- Vorbereitung ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into lager(betrieb_id, text, einheit, bestand, mindest, ort)
values (current_setting('test.a')::uuid, 'Kabel NYM 3x1,5', 'm', 0, 50, 'Lager');
select set_config('test.l', (select id::text from lager where text = 'Kabel NYM 3x1,5'), false);
insert into auftraege(betrieb_id, nr, titel) values (current_setting('test.a')::uuid, 'AU-2026-8001', 'Lagerprüfung');
select set_config('test.au', (select id::text from auftraege where nr = 'AU-2026-8001'), false);

-- ---------- 1. Zugang erhöht den Bestand ----------
select public.lager_buchen(current_setting('test.l')::uuid, 'zugang', 100, 'Lieferung Großhandel') as z1 \gset
select pg_temp.pruef((:'z1'::jsonb ->> 'bestand')::numeric = 100, 'Zugang von 100 setzt den Bestand auf 100');
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 100, 'Bestand steht im Lagerartikel');

-- ---------- 2. Abgang auf eine Baustelle ----------
select public.lager_buchen(current_setting('test.l')::uuid, 'abgang', 30, 'Verbrauch', current_setting('test.au')::uuid) as z2 \gset
select pg_temp.pruef((:'z2'::jsonb ->> 'bestand')::numeric = 70, 'Abgang von 30 lässt 70 übrig');
select pg_temp.pruef((select auftrag_id from lager_bewegungen where art = 'abgang' and menge = 30) = current_setting('test.au')::uuid, 'Abgang hängt am Auftrag');
select pg_temp.pruef((select grund from lager_bewegungen where art = 'abgang' and menge = 30) = 'Verbrauch', 'Grund der Bewegung ist gespeichert');

-- ---------- 3. Bestand darf nicht negativ werden ----------
do $$ declare ok boolean := false; begin
  begin perform public.lager_buchen(current_setting('test.l')::uuid, 'abgang', 1000, 'zu viel'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Abgang über dem Bestand wird abgelehnt');
end $$;
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 70, 'Abgelehnter Abgang ändert den Bestand nicht');

-- ---------- 4. Unsinnige Eingaben ----------
do $$ declare ok boolean := false; begin
  begin perform public.lager_buchen(current_setting('test.l')::uuid, 'abgang', 0, null); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Menge 0 wird abgelehnt');
  ok := false;
  begin perform public.lager_buchen(current_setting('test.l')::uuid, 'abgang', -5, null); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Negative Menge wird abgelehnt');
  ok := false;
  begin perform public.lager_buchen(current_setting('test.l')::uuid, 'zauberei', 5, null); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Unbekannte Art wird abgelehnt');
end $$;

-- ---------- 5. Fremder Betrieb und fremder Auftrag ----------
select pg_temp.als('33333333-3333-3333-3333-333333333333');
do $$ declare ok boolean := false; begin
  begin perform public.lager_buchen(current_setting('test.l')::uuid, 'zugang', 5, null); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Fremder Betrieb kann nicht auf das Lager buchen');
end $$;
select pg_temp.pruef((select count(*) from lager_bewegungen) = 0, 'Fremder Betrieb sieht keine Bewegungen');

select pg_temp.als('11111111-1111-1111-1111-111111111111');
-- Fremdauftrag von Betrieb B: nur als Dienst anlegen (RLS würde es sonst zu Recht verbieten)
reset role;
insert into public.lager(betrieb_id, text, bestand) values (current_setting('test.b')::uuid, 'Fremder Artikel Prüfung', 5);
select set_config('test.fl', (select id::text from public.lager where text = 'Fremder Artikel Prüfung'), false);
select pg_temp.als('11111111-1111-1111-1111-111111111111');
do $$ declare ok boolean := false; begin
  begin perform public.lager_buchen(current_setting('test.l')::uuid, 'abgang', 1, 'fremder Auftrag', current_setting('test.fl')::uuid); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Auftrag eines anderen Betriebs wird abgelehnt');
end $$;

-- ---------- 6. Bewegungen sind unveränderlich ----------
select public.lager_buchen(current_setting('test.l')::uuid, 'korrektur', 2, 'Zählfehler');
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 72, 'Korrektur zählt zum Bestand');
-- als angemeldeter Nutzer prüfen: der Superuser umgeht Rechte
select pg_temp.als('11111111-1111-1111-1111-111111111111');
do $$ declare ok boolean := false; begin
  begin update public.lager_bewegungen set menge = 500; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Bewegung lässt sich nicht ändern');
  ok := false;
  begin delete from public.lager_bewegungen; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Bewegung lässt sich nicht löschen');
end $$;

-- ---------- 7. Bestand ist immer die Summe ----------
reset role;
select pg_temp.pruef(
  (select bestand from public.lager where id = current_setting('test.l')::uuid) =
  (select coalesce(sum(case when art = 'abgang' then -menge else menge end), 0) from public.lager_bewegungen where lager_id = current_setting('test.l')::uuid),
  'Bestand entspricht der Summe der Bewegungen');

-- ---------- 8. Aufräumen ----------
-- Bewegungen sind für Nutzer unveränderlich; aufgeräumt wird als Dienst.
reset role;
delete from public.lager_bewegungen where lager_id = current_setting('test.l')::uuid;
delete from public.lager where id = current_setting('test.l')::uuid;
delete from public.auftraege where nr = 'AU-2026-8001';
delete from public.lager where id = current_setting('test.fl')::uuid;

reset role;
select 'LAGER BESTANDEN' as ergebnis;
