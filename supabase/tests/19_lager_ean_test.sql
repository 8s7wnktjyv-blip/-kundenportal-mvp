-- Modul E Teil 3: EAN/GTIN ist formatgeprüft und je Betrieb eindeutig.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);

select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into public.lager(betrieb_id, text, ean)
values (current_setting('test.a')::uuid, 'Testartikel EAN', '4006381333931');
select pg_temp.pruef((select ean from public.lager where text = 'Testartikel EAN') = '4006381333931', 'EAN bleibt als Text mit führenden Nullen speicherbar');

do $$ declare ok boolean := false; begin
  begin
    insert into public.lager(betrieb_id, text, ean)
    values (current_setting('test.a')::uuid, 'Doppelte EAN', '4006381333931');
  exception when unique_violation then ok := true;
  end;
  perform pg_temp.pruef(ok, 'Dieselbe EAN ist innerhalb eines Betriebs eindeutig');
end $$;

do $$ declare ok boolean := false; begin
  begin
    insert into public.lager(betrieb_id, text, ean)
    values (current_setting('test.a')::uuid, 'Ungültige EAN', '12345');
  exception when check_violation then ok := true;
  end;
  perform pg_temp.pruef(ok, 'EAN mit ungültiger Länge wird abgelehnt');
end $$;

select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into public.lager(betrieb_id, text, ean)
values (current_setting('test.b')::uuid, 'Gleiche EAN in anderem Betrieb', '4006381333931');
select pg_temp.pruef((select count(*) from public.lager where ean = '4006381333931') = 1, 'Andere Betriebe sehen die EAN des jeweils eigenen Artikels');

reset role;
delete from public.lager where ean = '4006381333931';
reset role;
select 'LAGER-EAN BESTANDEN' as ergebnis;
