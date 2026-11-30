-- Prüft, dass die App genau die Funktionen gemeldet bekommt, die die Datenbank
-- freigeschaltet hat. Läuft nach 13_grundlagen_test.sql.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;
create or replace function pg_temp.hat(f text) returns boolean language sql stable as $$
  select exists (select 1 from jsonb_array_elements_text(public.meine_funktionen()) x where x = f);
$$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);

-- ---------- 1. Edition Pro: alles außer ungekauften Modulen ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(pg_temp.hat('kunden'), 'Kunden sind freigeschaltet');
select pg_temp.pruef(pg_temp.hat('rechnungen'), 'Rechnungen sind freigeschaltet');
select pg_temp.pruef(pg_temp.hat('plantafel'), 'Pro: Plantafel ist freigeschaltet');
select pg_temp.pruef(not pg_temp.hat('brichtnicht'), 'Unbekannte Funktion meldet nichts');
select pg_temp.pruef(not pg_temp.hat('hausverwaltung'), 'Zusatzmodul ohne Kauf fehlt');
select pg_temp.pruef(jsonb_array_length(public.meine_funktionen()) >= 20, 'Liste ist vollständig');

-- ---------- 2. Edition Start mit gekauftem Fristen-Modul ----------
select pg_temp.als('55555555-5555-5555-5555-555555555555');
select public.edition_setzen(current_setting('test.a')::uuid, 'start', '{fristen}');
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(not pg_temp.hat('plantafel'), 'Start: Plantafel fehlt in der Liste');
select pg_temp.pruef(not pg_temp.hat('nachfassen'), 'Start: Nachfassen fehlt');
select pg_temp.pruef(pg_temp.hat('fristen'), 'Gekauftes Fristen-Modul ist dabei');
select pg_temp.pruef(pg_temp.hat('rechnungen'), 'Rechnungen bleiben in Start');
select pg_temp.pruef(pg_temp.hat('kunden') and pg_temp.hat('angebote') and pg_temp.hat('auftraege'), 'Kernablauf bleibt in Start');

-- ---------- 3. Zurück auf Pro ----------
select pg_temp.als('55555555-5555-5555-5555-555555555555');
select public.edition_setzen(current_setting('test.a')::uuid, 'pro', '{}');
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(pg_temp.hat('plantafel') and not pg_temp.hat('fristen'), 'Zurück auf Pro: Plantafel ja, Fristen nein');

-- ---------- 4. Ohne Anmeldung nicht abrufbar ----------
select pg_temp.als('');
do $$ declare ok boolean := false; begin
  begin perform public.meine_funktionen(); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Ohne Anmeldung keine Funktionsliste');
end $$;

reset role;
select 'FUNKTIONEN BESTANDEN' as ergebnis;
