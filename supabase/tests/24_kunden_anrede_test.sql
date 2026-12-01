-- Migration 023: Kundenanrede mit gültigen Werten und sicherem Standard.
\set ON_ERROR_STOP on
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if;
  raise notice 'OK %', was;
end $$;
reset role;
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
set role authenticated;

insert into public.kunden(betrieb_id, name) values (current_setting('test.b')::uuid, 'UX-Test ohne Anrede') returning id \gset
select pg_temp.pruef((select anrede = 'keine_angabe' from public.kunden where id = :'id'), 'Neue Kunden erhalten ohne Angabe den sicheren Standard');

insert into public.kunden(betrieb_id, name, anrede) values
  (current_setting('test.b')::uuid, 'UX-Test Herr', 'herr'),
  (current_setting('test.b')::uuid, 'UX-Test Frau', 'frau'),
  (current_setting('test.b')::uuid, 'UX-Test Familie', 'familie'),
  (current_setting('test.b')::uuid, 'UX-Test Firma', 'firma'),
  (current_setting('test.b')::uuid, 'UX-Test Keine Angabe', 'keine_angabe');
select pg_temp.pruef((select count(*) = 5 from public.kunden where name in ('UX-Test Herr','UX-Test Frau','UX-Test Familie','UX-Test Firma','UX-Test Keine Angabe') and anrede in ('herr','frau','familie','firma','keine_angabe')), 'Alle fünf Anredeoptionen lassen sich speichern');

do $$ declare ok boolean := false; begin
  begin insert into public.kunden(betrieb_id, name, anrede) values (current_setting('test.b')::uuid, 'UX-Test ungültig', 'divers');
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Nicht angebotene Anredewerte werden abgelehnt');
end $$;

-- Kundenportal liefert dieselbe Anrede wie Druck und PDF
insert into public.angebote(betrieb_id, nr, kunde_id, titel, status, portal_aktiv)
  values (current_setting('test.b')::uuid, 'PORTAL-UX-01', (select id from public.kunden where name = 'UX-Test Frau'), 'UX-Test Portal', 'gesendet', true)
  returning portal_token \gset
select pg_temp.pruef((public.portal_angebot(:'portal_token')->'kunde'->>'anrede') = 'frau', 'Portal liefert die Anrede des Kunden');
select pg_temp.pruef((public.portal_angebot(:'portal_token')->'kunde'->>'name') = 'UX-Test Frau', 'Portal liefert Name und Anrede im selben Aufruf');
reset role;
