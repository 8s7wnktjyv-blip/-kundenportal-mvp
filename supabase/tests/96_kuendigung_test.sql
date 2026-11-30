\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false); if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;
reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
-- Montagekraft darf keine Löschung beantragen
select pg_temp.als('22222222-2222-2222-2222-222222222222');
do $$ declare ok boolean := false; begin
  begin perform public.loeschung_beantragen(current_setting('test.a')::uuid, true); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft kann keine Löschung beantragen');
end $$;
-- Fremder darf es auch nicht
select pg_temp.als('66666666-6666-6666-6666-666666666666');
do $$ declare ok boolean := false; begin
  begin perform public.loeschung_beantragen(current_setting('test.a')::uuid, true); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Fremder kann keine Löschung beantragen');
end $$;
-- Anonym erst recht nicht
select pg_temp.als('');
do $$ declare ok boolean := false; begin
  begin perform public.loeschung_beantragen(current_setting('test.a')::uuid, true); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Anonym kann keine Löschung beantragen');
end $$;
-- Geschäftsführung beantragt und nimmt zurück
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(public.loeschung_beantragen(current_setting('test.a')::uuid, true) is not null, 'Geschäftsführung beantragt Löschung');
select pg_temp.pruef((select loeschung_beantragt_am from betriebe where id = current_setting('test.a')::uuid) is not null, 'Antrag gespeichert');
-- Betreiber sieht den Antrag
select pg_temp.als('55555555-5555-5555-5555-555555555555');
select pg_temp.pruef((select count(*) from jsonb_array_elements(public.betreiber_betriebe()) x where x->>'loeschung_beantragt_am' is not null) = 1, 'Betreiber sieht den Löschantrag');
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select pg_temp.pruef(public.loeschung_beantragen(current_setting('test.a')::uuid, false) is null, 'Antrag zurückgenommen');
select pg_temp.pruef((select loeschung_beantragt_am from betriebe where id = current_setting('test.a')::uuid) is null, 'Kein Antrag mehr gespeichert');
reset role;
