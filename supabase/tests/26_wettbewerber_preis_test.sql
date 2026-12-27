-- Migration 025: Genannter Wettbewerberpreis am abgelehnten Angebot.
-- (Testnummer folgt dem Muster der letzten Updates: Migration 024 -> Test 25.)
\set ON_ERROR_STOP on
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if;
  raise notice 'OK %', was;
end $$;
reset role;

-- Spalte vorhanden, leer erlaubt, Zahl mit zwei Nachkommastellen
select pg_temp.pruef((select count(*) = 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'angebote' and column_name = 'wettbewerber_preis'
    and data_type = 'numeric' and is_nullable = 'YES'),
  'Angebot hat den optionalen Wettbewerberpreis (numeric, darf leer sein)');

-- Testbetrieb mit Geschäftsführung und fremdem Betrieb
insert into auth.users(id, email) values
  ('26000000-0000-0000-0000-000000000001', 'preis-gf@test.de'),
  ('26000000-0000-0000-0000-000000000002', 'preis-fremd@test.de')
  on conflict (id) do nothing;
insert into public.betriebe(id, name, gewerk, anfrage_token, created_at) values
  ('26000000-0000-0000-0000-000000000010', 'Preis-Testbetrieb', 'Elektro', 'preistest0000000000000001', now() - interval '40 days'),
  ('26000000-0000-0000-0000-000000000020', 'Preis-Fremdbetrieb', 'Elektro', 'preistest0000000000000002', now() - interval '40 days')
  on conflict (id) do nothing;
insert into public.mitglieder(betrieb_id, user_id, rolle, name, email, aktiv) values
  ('26000000-0000-0000-0000-000000000010', '26000000-0000-0000-0000-000000000001', 'gf', 'Preis GF', 'preis-gf@test.de', true),
  ('26000000-0000-0000-0000-000000000020', '26000000-0000-0000-0000-000000000002', 'gf', 'Preis Fremd', 'preis-fremd@test.de', true)
  on conflict do nothing;

-- Ohne Preis bleibt die Spalte leer (bestehende Angebote unverändert)
insert into public.angebote(betrieb_id, nr, titel, netto, status)
  values ('26000000-0000-0000-0000-000000000010', 'PREIS-01', 'Ohne Wettbewerberpreis', 1000, 'gesendet')
  returning id \gset preis_
select pg_temp.pruef((select wettbewerber_preis is null from public.angebote where id = :'preis_id'),
  'Ohne Angabe bleibt der Wettbewerberpreis leer');

-- Ablehnung mit genanntem Preis speichern (wie die App)
select set_config('request.jwt.claim.sub', '26000000-0000-0000-0000-000000000001', false);
set role authenticated;
update public.angebote set status = 'abgelehnt', ablehngrund = 'Preis zu hoch', wettbewerber_preis = 850.50
  where id = :'preis_id';
select pg_temp.pruef((select status = 'abgelehnt' and wettbewerber_preis = 850.50 from public.angebote where id = :'preis_id'),
  'Ablehnung mit Wettbewerberpreis wird gespeichert');
reset role;

-- Null oder negativ ist kein genannter Preis und wird abgelehnt
do $$ declare ok boolean := false; begin
  begin update public.angebote set wettbewerber_preis = 0 where nr = 'PREIS-01';
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Wettbewerberpreis 0 wird abgelehnt (leer lassen statt 0)');
end $$;
do $$ declare ok boolean := false; begin
  begin update public.angebote set wettbewerber_preis = -5 where nr = 'PREIS-01';
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Negativer Wettbewerberpreis wird abgelehnt');
end $$;

-- RLS unverändert: Ein fremder Betrieb sieht das Angebot nicht und ändert nichts
select set_config('request.jwt.claim.sub', '26000000-0000-0000-0000-000000000002', false);
set role authenticated;
select pg_temp.pruef((select count(*) = 0 from public.angebote where id = :'preis_id'),
  'Fremder Betrieb sieht das Angebot mit Wettbewerberpreis nicht');
update public.angebote set wettbewerber_preis = 1 where id = :'preis_id';
reset role;
select pg_temp.pruef((select wettbewerber_preis = 850.50 from public.angebote where id = :'preis_id'),
  'Fremder Betrieb kann den Wettbewerberpreis nicht ändern');
reset role;
