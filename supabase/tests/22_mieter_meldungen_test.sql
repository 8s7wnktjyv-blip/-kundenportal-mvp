-- Punkt 8: Mieter-Meldung per QR. Alle Inhalte und Objekte sind synthetische Testdaten.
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
select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into public.objekte(betrieb_id, name, strasse, eigentuemer)
  select betrieb_id, 'Synthetisches Objekt A', 'Teststraße 1', 'Nur Test-WEG'
  from public.mitglieder where user_id = auth.uid() and rolle = 'gf' limit 1
  returning id, mieter_melde_token \gset
select set_config('test.objekt_a', :'id', false);
select set_config('test.token_a', :'mieter_melde_token', false);
select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into public.objekte(betrieb_id, name)
  select betrieb_id, 'Synthetisches Objekt B' from public.mitglieder where user_id = auth.uid() and rolle = 'gf' limit 1
  returning id, mieter_melde_token \gset
select set_config('test.objekt_b', :'id', false);
select set_config('test.token_b', :'mieter_melde_token', false);

-- Öffentlicher Link zeigt nur Namen, nimmt eine Meldung an, gibt aber keine Tabelle frei.
select pg_temp.als('');
select pg_temp.pruef(length(current_setting('test.token_a')) = 36, 'Objekt bekommt ein zufälliges, ausreichend langes QR-Token');
select pg_temp.pruef(public.portal_mieter_objekt(current_setting('test.token_a'))->'objekt'->>'name' = 'Synthetisches Objekt A', 'Öffentlicher Link zeigt das Objekt');
select pg_temp.pruef(public.portal_mieter_objekt('ungueltig') is null, 'Ungültiger oder kurzer Token zeigt kein Objekt');
select pg_temp.pruef(public.portal_mieter_objekt(current_setting('test.token_a'))::text not like '%strasse%' and public.portal_mieter_objekt(current_setting('test.token_a'))::text not like '%eigentuemer%', 'Öffentliche Objektansicht enthält weder Adresse noch Eigentümer');
select public.portal_mieter_meldung_einreichen(current_setting('test.token_a'), 'Wasser im Keller', 'Technikraum', 'Synthetischer Test: Wasser am Boden entdeckt.') as meldung_id \gset
select set_config('test.meldung_id', :'meldung_id', false);
do $$ declare ok boolean := false; begin
  begin perform count(*) from public.mieter_meldungen;
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Anonyme Besucher können Meldungen nicht auflisten');
end $$;
do $$ declare ok boolean; begin
  select not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'mieter_meldungen'
    and column_name in ('name','mieter_name','email','telefon','ip','ip_adresse')) into ok;
  perform pg_temp.pruef(ok, 'Meldetabelle enthält keine Namen, Kontaktdaten oder IP-Adresse');
end $$;
do $$ declare i integer; ok boolean := false; begin
  for i in 1..9 loop
    perform public.portal_mieter_meldung_einreichen(current_setting('test.token_a'), 'Synthetische Meldung ' || i, '', 'Nur generische CI-Testdaten.');
  end loop;
  begin perform public.portal_mieter_meldung_einreichen(current_setting('test.token_a'), 'Elfte Meldung', '', 'Soll gebremst werden.');
  exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Mehr als zehn Meldungen je Objekt in zehn Minuten werden gebremst');
end $$;
do $$ declare ok boolean := false; begin
  begin perform public.portal_mieter_meldung_einreichen('kurz', 'Fehler', '', 'Test');
  exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Ungültiger Token kann keine Meldung einreichen');
end $$;
do $$ declare ok boolean := false; begin
  begin perform public.portal_mieter_meldung_einreichen(current_setting('test.token_a'), 'X', '', 'Y');
  exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Zu kurze Betreff- und Beschreibungstexte werden abgelehnt');
end $$;

-- Mitglieder sehen nur den eigenen Betrieb; Statusänderung bleibt Büro/GF vorbehalten.
select pg_temp.als('22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) = 10 from public.mieter_meldungen where objekt_id = current_setting('test.objekt_a')::uuid), 'Montagekraft des Betriebs sieht dessen Meldungen');
do $$ declare n integer; begin
  update public.mieter_meldungen set status = 'erledigt' where id = current_setting('test.meldung_id')::uuid;
  get diagnostics n = row_count;
  perform pg_temp.pruef(n = 0, 'Montagekraft kann Meldungsstatus nicht ändern');
end $$;
select pg_temp.als('33333333-3333-3333-3333-333333333333');
select pg_temp.pruef((select count(*) = 0 from public.mieter_meldungen where objekt_id = current_setting('test.objekt_a')::uuid), 'Anderer Betrieb kann Meldungen nicht lesen');
do $$ declare ok boolean := false; begin
  begin perform public.mieter_melde_token_erneuern(current_setting('test.objekt_a')::uuid);
  exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Fremder Betrieb kann QR-Token nicht erneuern');
end $$;

-- Nur Geschäftsführung oder Büro dürfen einen QR-Link erneuern; Alt-Token verfällt sofort.
select pg_temp.als('11111111-1111-1111-1111-111111111111');
select public.mieter_melde_token_erneuern(current_setting('test.objekt_a')::uuid) as token_neu \gset
select set_config('test.token_neu', :'token_neu', false);
select pg_temp.pruef(current_setting('test.token_neu') <> current_setting('test.token_a'), 'Erneuern erzeugt einen neuen Token');
select pg_temp.pruef(public.portal_mieter_objekt(current_setting('test.token_a')) is null and public.portal_mieter_objekt(current_setting('test.token_neu')) is not null, 'Alter QR-Link wird nach Erneuerung ungültig');
update public.mieter_meldungen set status = 'in_arbeit', bearbeitet_at = now() where id = current_setting('test.meldung_id')::uuid;
select pg_temp.pruef((select status = 'in_arbeit' and bearbeitet_at is not null from public.mieter_meldungen where id = current_setting('test.meldung_id')::uuid), 'Geschäftsführung kann Status und Bearbeitungszeit setzen');

reset role;
delete from public.objekte where id in (current_setting('test.objekt_a')::uuid, current_setting('test.objekt_b')::uuid);
select 'MIETER-MELDUNGEN BESTANDEN' as ergebnis;
