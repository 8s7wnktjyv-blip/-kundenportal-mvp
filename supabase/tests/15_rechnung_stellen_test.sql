-- Modul F Teil 1: Nummernvergabe in der Datenbank, Festschreibung, Storno,
-- Korrektur. Jede fehlgeschlagene Prüfung bricht mit Fehler ab.
\set ON_ERROR_STOP on
create or replace function pg_temp.als(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false);
  if u = '' then execute 'set role anon'; else execute 'set role authenticated'; end if; end $$;
create or replace function pg_temp.pruef(ok boolean, was text) returns void language plpgsql as $$ begin
  if not ok then raise exception 'PRÜFUNG FEHLGESCHLAGEN: %', was; end if; raise notice 'OK %', was; end $$;

reset role;
select set_config('test.a', (select betrieb_id::text from public.mitglieder where user_id = '11111111-1111-1111-1111-111111111111' and rolle = 'gf' limit 1), false);
select set_config('test.b', (select betrieb_id::text from public.mitglieder where user_id = '33333333-3333-3333-3333-333333333333' and rolle = 'gf' limit 1), false);

-- ---------- Vorbereitung: Betrieb A bekommt Anschrift und Steuernummer ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
update betriebe set strasse = 'Ringstr. 1', plz = '91054', ort = 'Erlangen', ust_id = 'DE123456789'
 where id = current_setting('test.a')::uuid;
insert into kunden(betrieb_id, name, strasse, plz, ort) values (current_setting('test.a')::uuid, 'Testkunde Rechnung', 'Hauptstr. 1', '91054', 'Erlangen');
select set_config('test.k', (select id::text from kunden where name = 'Testkunde Rechnung'), false);
insert into rechnungen(betrieb_id, nr, kunde_id, status, netto, brutto, mwst, datum, leistungszeitraum, steuerfall, positionen)
values (current_setting('test.a')::uuid, 'ENTWURF-test01', current_setting('test.k')::uuid, 'entwurf', 100, 119, 19,
        current_date, 'November 2026', 'normal',
        '[{"id":"p1","typ":"pos","text":"Arbeit","menge":1,"einheit":"Std.","preis":100}]'::jsonb);
select set_config('test.r1', (select id::text from rechnungen where nr = 'ENTWURF-test01'), false);

-- ---------- 1. Stellen vergibt eine echte Nummer ----------
select public.rechnung_stellen(current_setting('test.r1')::uuid) as st \gset
select pg_temp.pruef(:'st'::jsonb ->> 'nr' like 'RE-____-%', 'Stellen liefert eine Rechnungsnummer');
select pg_temp.pruef((select status from rechnungen where id = current_setting('test.r1')::uuid) = 'gestellt', 'Rechnung steht auf gestellt');
select pg_temp.pruef((select gestellt_at from rechnungen where id = current_setting('test.r1')::uuid) is not null, 'Zeitpunkt des Stellens ist festgehalten');
select pg_temp.pruef((select faellig from rechnungen where id = current_setting('test.r1')::uuid) = (select datum + 14 from rechnungen where id = current_setting('test.r1')::uuid), 'Fälligkeit aus Zahlungsziel');
select pg_temp.pruef((select count(*) from verlauf where bezug_id = current_setting('test.r1')::uuid and text like 'Rechnung RE-%') = 1, 'Stellen steht im Verlauf');
select pg_temp.pruef((select nr from rechnungen where id = current_setting('test.r1')::uuid) not like 'ENTWURF%', 'Entwurfsnummer ist ersetzt');

-- ---------- 2. Zweimal stellen geht nicht ----------
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stellen(current_setting('test.r1')::uuid); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Eine gestellte Rechnung lässt sich nicht erneut stellen');
end $$;

-- ---------- 3. Nach dem Stellen unveränderbar ----------
do $$ declare ok boolean := false; begin
  begin update public.rechnungen set nr = 'RE-1999-9999' where id = current_setting('test.r1')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Rechnungsnummer ist festgeschrieben');
  ok := false;
  begin update public.rechnungen set brutto = 1 where id = current_setting('test.r1')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Rechnungsbetrag ist festgeschrieben');
end $$;

-- ---------- 4. Berechtigungen ----------
select pg_temp.als('22222222-2222-2222-2222-222222222222');
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stellen(current_setting('test.r1')::uuid); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft kann keine Rechnung stellen');
end $$;
select pg_temp.als('33333333-3333-3333-3333-333333333333');
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stellen(current_setting('test.r1')::uuid); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Fremder Betrieb kann keine fremde Rechnung stellen');
end $$;

-- ---------- 5. Pflichtangaben werden geprüft ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
insert into rechnungen(betrieb_id, nr, kunde_id, status, netto, brutto, datum, leistungszeitraum, positionen)
values (current_setting('test.a')::uuid, 'ENTWURF-test02', current_setting('test.k')::uuid, 'entwurf', 50, 59.5, current_date, null,
        '[{"id":"p2","typ":"pos","text":"Arbeit","menge":1,"einheit":"Std.","preis":50}]'::jsonb);
select set_config('test.r2', (select id::text from rechnungen where nr = 'ENTWURF-test02'), false);
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stellen(current_setting('test.r2')::uuid); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Rechnung ohne Leistungszeitraum wird abgelehnt');
end $$;
insert into kunden(betrieb_id, name) values (current_setting('test.a')::uuid, 'Kunde ohne Anschrift');
select set_config('test.k2', (select id::text from kunden where name = 'Kunde ohne Anschrift'), false);
insert into rechnungen(betrieb_id, nr, kunde_id, status, netto, brutto, datum, leistungszeitraum, positionen)
values (current_setting('test.a')::uuid, 'ENTWURF-test03', current_setting('test.k2')::uuid, 'entwurf', 50, 59.5, current_date, 'November 2026',
        '[{"id":"p3","typ":"pos","text":"Arbeit","menge":1,"einheit":"Std.","preis":50}]'::jsonb);
select set_config('test.r3', (select id::text from rechnungen where nr = 'ENTWURF-test03'), false);
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stellen(current_setting('test.r3')::uuid); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Rechnung an Kunde ohne Anschrift wird abgelehnt');
end $$;

-- ---------- 6. Korrekturrechnung als Entwurf ----------
select public.rechnung_korrektur_anlegen(current_setting('test.r1')::uuid, 'Betrag war zu niedrig') as ko \gset
select set_config('test.rk', (:'ko'::jsonb ->> 'id'), false);
select pg_temp.pruef((select korrektur_von from rechnungen where id = current_setting('test.rk')::uuid) = current_setting('test.r1')::uuid, 'Korrekturentwurf verweist auf die Ursprungsrechnung');
select pg_temp.pruef((select status from rechnungen where id = current_setting('test.rk')::uuid) = 'entwurf', 'Korrekturrechnung startet als Entwurf');
select pg_temp.pruef((select nr from rechnungen where id = current_setting('test.rk')::uuid) like 'ENTWURF-%', 'Korrekturentwurf hat noch keine echte Nummer');

-- ---------- 7. Storno ----------
select public.rechnung_stornieren(current_setting('test.r1')::uuid, 'Auftrag wurde storniert') as sg \gset
select set_config('test.g', (:'sg'::jsonb ->> 'id'), false);
select pg_temp.pruef((:'sg'::jsonb ->> 'nr') like 'RE-____-%', 'Stornorechnung bekommt eine eigene Nummer');
select pg_temp.pruef((select storno_von from rechnungen where id = current_setting('test.g')::uuid) = current_setting('test.r1')::uuid, 'Stornorechnung verweist auf die Ursprungsrechnung');
select pg_temp.pruef((select art from rechnungen where id = current_setting('test.g')::uuid) = 'gutschrift', 'Storno ist eine Gutschrift');
select pg_temp.pruef((select brutto from rechnungen where id = current_setting('test.g')::uuid) = -119 and (select netto from rechnungen where id = current_setting('test.g')::uuid) = -100, 'Storno dreht die Beträge um');
select pg_temp.pruef((select storno_grund from rechnungen where id = current_setting('test.g')::uuid) = 'Auftrag wurde storniert', 'Stornogrund ist gespeichert');
select pg_temp.pruef((select status from rechnungen where id = current_setting('test.r1')::uuid) = 'storniert', 'Ursprungsrechnung ist als storniert gekennzeichnet');
select pg_temp.pruef((select count(*) from verlauf where bezug_id = current_setting('test.r1')::uuid and text like 'Storniert durch%') = 1, 'Storno steht im Verlauf');
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stornieren(current_setting('test.r1')::uuid, 'nochmal'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Eine Rechnung lässt sich nur einmal stornieren');
  ok := false;
  begin perform public.rechnung_stornieren(current_setting('test.g')::uuid, 'Storno stornieren'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Eine Stornorechnung lässt sich nicht stornieren');
  ok := false;
  begin perform public.rechnung_stornieren(current_setting('test.r2')::uuid, 'Entwurf'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Ein Entwurf lässt sich nicht stornieren');
end $$;
select pg_temp.als('22222222-2222-2222-2222-222222222222');
do $$ declare ok boolean := false; begin
  begin perform public.rechnung_stornieren(current_setting('test.r3')::uuid, 'x'); exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Montagekraft kann nicht stornieren');
end $$;

-- ---------- 8. Verknüpfung ist nach dem Stellen fest ----------
select pg_temp.als('11111111-1111-1111-1111-111111111111');
do $$ declare ok boolean := false; begin
  begin update public.rechnungen set storno_von = current_setting('test.g')::uuid where id = current_setting('test.r1')::uuid; exception when others then ok := true; end;
  perform pg_temp.pruef(ok, 'Verknüpfung einer gestellten Rechnung ist festgeschrieben');
end $$;

reset role;
select 'RECHNUNG STELLEN BESTANDEN' as ergebnis;
