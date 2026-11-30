-- Modul E Teil 2: Ein von Hand gesetzter Bestand wird zur Bewegung
-- (beim Anlegen „Anfangsbestand“, beim Ändern „Korrektur“).
-- Jede fehlgeschlagene Prüfung bricht mit Fehler ab.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);

-- ---------- 1. Neuer Artikel mit Bestand bekommt einen Anfangsbestand ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into lager(betrieb_id, text, einheit, bestand, mindest, ort)
values (current_setting('test.a')::uuid, 'Kabel NYM 5x1,5', 'm', 10, 8, 'Lager');
select set_config('test.l', (select id::text from lager where text = 'Kabel NYM 5x1,5'), false);
select pg_temp.pruef((select count(*) from lager_bewegungen where lager_id = current_setting('test.l')::uuid) = 1, 'Neuer Artikel mit Bestand bekommt eine Bewegung');
select pg_temp.pruef((select art from lager_bewegungen where lager_id = current_setting('test.l')::uuid) = 'zugang', 'Die erste Bewegung ist ein Zugang');
select pg_temp.pruef((select grund from lager_bewegungen where lager_id = current_setting('test.l')::uuid) = 'Anfangsbestand', 'Sie heißt Anfangsbestand');
select pg_temp.pruef((select menge from lager_bewegungen where lager_id = current_setting('test.l')::uuid) = 10, 'Sie hat die Menge des Bestands');
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 10, 'Der Bestand steht unverändert im Artikel');

-- ---------- 2. Die erste Entnahme geht jetzt ----------
select public.lager_buchen(current_setting('test.l')::uuid, 'abgang', 3, 'Verbrauch') as e1 \gset
select pg_temp.pruef((:'e1'::jsonb ->> 'bestand')::numeric = 7, 'Erste Entnahme bucht ab (10 − 3 = 7)');

-- ---------- 3. Artikel ohne Bestand bekommt keine Bewegung ----------
insert into lager(betrieb_id, text) values (current_setting('test.a')::uuid, 'Ohne Bestand');
select set_config('test.l0', (select id::text from lager where text = 'Ohne Bestand'), false);
select pg_temp.pruef((select count(*) from lager_bewegungen where lager_id = current_setting('test.l0')::uuid) = 0, 'Artikel ohne Bestand bekommt keine Bewegung');

-- ---------- 4. Bestand von Hand nach oben: Korrektur ----------
update lager set bestand = 12 where id = current_setting('test.l')::uuid;
select pg_temp.pruef((select count(*) from lager_bewegungen where lager_id = current_setting('test.l')::uuid) = 3, 'Geänderter Bestand wird als Bewegung gebucht');
select pg_temp.pruef((select art from lager_bewegungen where lager_id = current_setting('test.l')::uuid order by created_at desc limit 1) = 'korrektur', 'Nach oben heißt Korrektur');
select pg_temp.pruef((select grund from lager_bewegungen where lager_id = current_setting('test.l')::uuid order by created_at desc limit 1) = 'Korrektur', 'Der Grund ist Korrektur');
select pg_temp.pruef((select menge from lager_bewegungen where lager_id = current_setting('test.l')::uuid order by created_at desc limit 1) = 5, 'Die Korrektur beträgt 5 (7 + 5 = 12)');
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 12, 'Bestand ist 12');

-- ---------- 5. Bestand von Hand nach unten: Abgang mit Grund Korrektur ----------
update lager set bestand = 4 where id = current_setting('test.l')::uuid;
select pg_temp.pruef((select art from lager_bewegungen where lager_id = current_setting('test.l')::uuid order by created_at desc limit 1) = 'abgang', 'Nach unten heißt Abgang');
select pg_temp.pruef((select menge from lager_bewegungen where lager_id = current_setting('test.l')::uuid order by created_at desc limit 1) = 8, 'Die Korrektur beträgt 8 (12 − 8 = 4)');
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 4, 'Bestand ist 4');

-- ---------- 6. Derselbe Bestand bucht nichts ----------
update lager set bestand = 4 where id = current_setting('test.l')::uuid;
select pg_temp.pruef((select count(*) from lager_bewegungen where lager_id = current_setting('test.l')::uuid) = 4, 'Gleicher Bestand bucht keine weitere Bewegung');

-- ---------- 7. Negativer Bestand wird abgelehnt ----------
do $$ declare ok boolean := false; begin
  begin update public.lager set bestand = -1 where id = current_setting('test.l')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Negativer Bestand wird abgelehnt');
end $$;
select pg_temp.pruef((select bestand from lager where id = current_setting('test.l')::uuid) = 4, 'Abgelehnter Bestand ändert nichts');

-- ---------- 8. Bestand ist immer die Summe der Bewegungen ----------
reset role;
select pg_temp.pruef(
  (select bestand from public.lager where id = current_setting('test.l')::uuid) =
  (select coalesce(sum(case when art = 'abgang' then -menge else menge end), 0) from public.lager_bewegungen where lager_id = current_setting('test.l')::uuid),
  'Bestand entspricht der Summe der Bewegungen');

-- ---------- 9. Aufräumen ----------
-- Bewegungen sind für Nutzer unveränderlich; aufgeräumt wird als Dienst.
reset role;
delete from public.lager_bewegungen
 where lager_id in (current_setting('test.l')::uuid, current_setting('test.l0')::uuid);
delete from public.lager
 where id in (current_setting('test.l')::uuid, current_setting('test.l0')::uuid);

reset role;
select 'LAGER-ANFANGSBESTAND BESTANDEN' as ergebnis;
