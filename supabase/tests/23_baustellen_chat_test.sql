-- Punkt 9: Baustellen-Chat. Ausschließlich synthetische Testdaten.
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
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);

select pg_temp.als('33333333-3333-3333-3333-333333333333');
insert into public.auftraege(betrieb_id, nr, titel)
values (current_setting('test.b')::uuid, 'AU-TEST-022-B', 'Synthetischer Chat-Fremdauftrag') returning id as auftrag_b \gset
select set_config('test.auftrag_b', :'auftrag_b', false);
select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into public.auftraege(betrieb_id, nr, titel)
values (current_setting('test.a')::uuid, 'AU-TEST-022-A', 'Synthetischer Chat-Auftrag') returning id as auftrag_a \gset
select set_config('test.auftrag_a', :'auftrag_a', false);

insert into public.baustellen_chat(betrieb_id, auftrag_id, text, user_id, created_at)
values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid,
  'Synthetische Nachricht vom Bauleiter.', '33333333-3333-3333-3333-333333333333', now() + interval '1 year')
returning id as nachricht_a \gset
select set_config('test.nachricht_a', :'nachricht_a', false);
select pg_temp.pruef((select user_id = auth.uid() and created_at <= now() and text = 'Synthetische Nachricht vom Bauleiter.' from public.baustellen_chat where id = current_setting('test.nachricht_a')::uuid), 'Autor und Zeitstempel werden auch bei manipulierten Eingaben serverseitig gesetzt');

do $$ declare ok boolean := false; begin
  begin insert into public.baustellen_chat(betrieb_id, auftrag_id, text)
    values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid, '   ');
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Leere Nachricht wird abgelehnt');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.baustellen_chat(betrieb_id, auftrag_id, text)
    values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid, repeat('x', 4001));
  exception when check_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Nachrichten über 4.000 Zeichen werden abgelehnt');
end $$;
do $$ declare ok boolean := false; begin
  begin insert into public.baustellen_chat(betrieb_id, auftrag_id, text)
    values (current_setting('test.a')::uuid, current_setting('test.auftrag_b')::uuid, 'Fremdauftrag');
  exception when foreign_key_violation then ok := true; end;
  perform pg_temp.pruef(ok, 'Nachricht kann keinem Auftrag eines anderen Betriebs zugeordnet werden');
end $$;
-- Anonyme Besucher haben weder Lese- noch Schreibzugriff.
select pg_temp.als('');
do $$ declare ok boolean := false; begin
  begin perform count(*) from public.baustellen_chat;
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Anonyme Besucher können Chat-Nachrichten nicht lesen');
end $$;

-- Eine aktive Montagekraft darf wie jedes andere aktive Teammitglied lesen und schreiben.
select pg_temp.als('22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) = 1 from public.baustellen_chat where auftrag_id = current_setting('test.auftrag_a')::uuid), 'Aktives Teammitglied kann den eigenen Auftrags-Chat lesen');
insert into public.baustellen_chat(betrieb_id, auftrag_id, text)
values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid, 'Synthetische Antwort der Montagekraft.') returning id as nachricht_m \gset
select set_config('test.nachricht_m', :'nachricht_m', false);
select pg_temp.pruef((select user_id = auth.uid() from public.baustellen_chat where id = current_setting('test.nachricht_m')::uuid), 'Aktives Teammitglied kann mit eigener Absender-ID schreiben');
do $$ declare ok boolean := false; begin
  begin update public.baustellen_chat set text = 'Bearbeitet' where id = current_setting('test.nachricht_m')::uuid;
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Chat-Nachrichten können nicht geändert werden');
end $$;
do $$ declare ok boolean := false; begin
  begin delete from public.baustellen_chat where id = current_setting('test.nachricht_m')::uuid;
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Chat-Nachrichten können nicht gelöscht werden');
end $$;

-- Andere Betriebe und inaktive Teammitglieder sehen den Chat nicht.
select pg_temp.als('33333333-3333-3333-3333-333333333333');
select pg_temp.pruef((select count(*) = 0 from public.baustellen_chat where id = current_setting('test.nachricht_a')::uuid), 'Anderer Betrieb kann den Chat nicht lesen');
do $$ declare ok boolean := false; begin
  begin insert into public.baustellen_chat(betrieb_id, auftrag_id, text)
    values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid, 'Fremder Betrieb');
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Anderer Betrieb kann keine Chat-Nachricht schreiben');
end $$;

select pg_temp.als('11111111-1111-1111-1111-111111111111');
update public.mitglieder set aktiv = false
where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222';
select pg_temp.als('22222222-2222-2222-2222-222222222222');
select pg_temp.pruef((select count(*) = 0 from public.baustellen_chat where auftrag_id = current_setting('test.auftrag_a')::uuid), 'Inaktives Teammitglied kann den Chat nicht lesen');
do $$ declare ok boolean := false; begin
  begin insert into public.baustellen_chat(betrieb_id, auftrag_id, text)
    values (current_setting('test.a')::uuid, current_setting('test.auftrag_a')::uuid, 'Inaktives Mitglied');
  exception when insufficient_privilege then ok := true; end;
  perform pg_temp.pruef(ok, 'Inaktives Teammitglied kann nicht schreiben');
end $$;

reset role;
update public.mitglieder set aktiv = true
where betrieb_id = current_setting('test.a')::uuid and user_id = '22222222-2222-2222-2222-222222222222';
delete from public.baustellen_chat where auftrag_id in (current_setting('test.auftrag_a')::uuid, current_setting('test.auftrag_b')::uuid);
delete from public.auftraege where id in (current_setting('test.auftrag_a')::uuid, current_setting('test.auftrag_b')::uuid);
select 'BAUSTELLEN-CHAT BESTANDEN' as ergebnis;
