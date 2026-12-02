-- Migration 024: Paket am Betrieb (Start/Pro), Rückruf-Wunsch, Zahlungslink (vorbereitet).
\set ON_ERROR_STOP on
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if;
  raise notice 'OK %', was;
end $$;
reset role;

-- Felder vorhanden?
select pg_temp.pruef((select count(*) = 1 from information_schema.columns where table_schema = 'public' and table_name = 'betriebe' and column_name = 'paket'), 'Betrieb hat das Paket (Start/Pro)');
select pg_temp.pruef((select count(*) = 1 from information_schema.columns where table_schema = 'public' and table_name = 'anfragen' and column_name = 'rueckruf'), 'Anfrage hat den Rückruf-Wunsch');
select pg_temp.pruef((select count(*) = 1 from information_schema.columns where table_schema = 'public' and table_name = 'anfragen' and column_name = 'rueckruf_zeitfenster'), 'Anfrage hat das Zeitfenster');
select pg_temp.pruef((select count(*) = 1 from information_schema.columns where table_schema = 'public' and table_name = 'rechnungen' and column_name = 'zahlungslink'), 'Rechnung hat das Feld für den Zahlungslink (vorbereitet, ausgeschaltet)');
select pg_temp.pruef((select count(*) = 1 from information_schema.columns where table_schema = 'public' and table_name = 'rechnungen' and column_name = 'zahlungslink_aktiv' and is_nullable = 'NO'), 'Zahlungslink ist je Rechnung freigegeben oder nicht (Standard: nicht)');

-- Testbetrieb mit Geschäftsführung und Büro
insert into auth.users(id, email) values
  ('25000000-0000-0000-0000-000000000001', 'paket-gf@test.de'),
  ('25000000-0000-0000-0000-000000000002', 'paket-buero@test.de')
  on conflict (id) do nothing;
insert into public.betriebe(id, name, gewerk, anfrage_token, created_at)
  values ('25000000-0000-0000-0000-000000000010', 'Paket-Testbetrieb', 'Elektro', 'pakettest0000000000000001', now() - interval '40 days')
  on conflict (id) do nothing;
insert into public.mitglieder(betrieb_id, user_id, rolle, name, email, aktiv) values
  ('25000000-0000-0000-0000-000000000010', '25000000-0000-0000-0000-000000000001', 'gf', 'Paket GF', 'paket-gf@test.de', true),
  ('25000000-0000-0000-0000-000000000010', '25000000-0000-0000-0000-000000000002', 'buero', 'Paket Büro', 'paket-buero@test.de', true)
  on conflict do nothing;

select pg_temp.pruef((select paket = 'pro' from public.betriebe where id = '25000000-0000-0000-0000-000000000010'), 'Bestehende Betriebe sind Pro – ohne Datenverlust');

-- Das Paket setzt nur der Betreiber: Betriebe dürfen die Funktion nicht ausführen
select pg_temp.pruef(not has_function_privilege('authenticated', 'public.betrieb_paket_setzen(uuid, text)', 'execute'), 'Angemeldete Betriebe dürfen das Paket nicht selbst setzen');
select pg_temp.pruef(not has_function_privilege('anon', 'public.betrieb_paket_setzen(uuid, text)', 'execute'), 'Ohne Anmeldung lässt sich das Paket nicht setzen');
select set_config('request.jwt.claim.sub', '25000000-0000-0000-0000-000000000001', false);
set role authenticated;
do $$ declare abgelehnt boolean := false; begin
  begin perform public.betrieb_paket_setzen('25000000-0000-0000-0000-000000000010', 'start');
  exception when others then abgelehnt := true; end;
  perform pg_temp.pruef(abgelehnt, 'Geschäftsführung kann das Paket nicht selbst ändern');
end $$;
reset role;
select pg_temp.pruef((select paket = 'pro' from public.betriebe where id = '25000000-0000-0000-0000-000000000010'), 'Das Paket bleibt Pro – nichts geändert');

-- Der Betreiber (Eigentümer der Funktion) setzt das Paket
select pg_temp.pruef(public.betrieb_paket_setzen('25000000-0000-0000-0000-000000000010', 'start') = 'start', 'Der Betreiber stellt den Betrieb auf Start');
select pg_temp.pruef((select paket = 'start' from public.betriebe where id = '25000000-0000-0000-0000-000000000010'), 'Paket steht auf Start, alle Daten bleiben');
do $$ declare abgelehnt boolean := false; begin
  begin perform public.betrieb_paket_setzen('25000000-0000-0000-0000-000000000010', 'gold');
  exception when others then abgelehnt := true; end;
  perform pg_temp.pruef(abgelehnt, 'Unbekanntes Paket wird abgelehnt');
end $$;

-- Rückruf-Wunsch über den Anfrage-Link (ohne Anmeldung)
select pg_temp.pruef(has_function_privilege('anon', 'public.anfrage_rueckruf_setzen(text, boolean, text)', 'execute'), 'Der Anfrage-Link darf den Rückruf-Wunsch ohne Anmeldung setzen');
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.pruef(public.anfrage_rueckruf_setzen('pakettest0000000000000001', true, 'heute 14–16 Uhr') = false, 'Ohne neue Anfrage entsteht kein Rückruf');
insert into public.anfragen(betrieb_id, kanal, betreff, status, created_at)
  values ('25000000-0000-0000-0000-000000000010', 'formular', 'Paket-Test Anfrage', 'neu', now()) returning id \gset
select pg_temp.pruef(public.anfrage_rueckruf_setzen('pakettest0000000000000001', true, 'heute 14–16 Uhr'), 'Rückruf-Wunsch wird gespeichert');
select pg_temp.pruef(public.anfrage_rueckruf_setzen('zu-kurz', true, null) = false, 'Ungültiger Link schreibt nichts');
select pg_temp.pruef((select rueckruf and rueckruf_zeitfenster = 'heute 14–16 Uhr' from public.anfragen where id = :'id'), 'Rückruf und Zeitfenster stehen an der Anfrage');
select pg_temp.pruef((select count(*) = 1 from public.anfragen where betrieb_id = '25000000-0000-0000-0000-000000000010' and rueckruf), 'Nur die gemeinte Anfrage bekommt den Rückruf');

-- Zahlungslink bleibt vorbereitet: ohne Freigabe kein Link
select pg_temp.pruef((select count(*) = 0 from public.rechnungen where zahlungslink_aktiv and zahlungslink is null), 'Ohne Zahlungslink keine Freigabe');
reset role;
