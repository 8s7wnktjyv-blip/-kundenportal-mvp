-- =====================================================================
-- 018 – Modul E Teil 2: Anfangsbestand und Korrektur sind Bewegungen
--
-- Nach Migration 017 ist der Bestand die Summe der Bewegungen. Ein neuer
-- Lagerartikel mit Bestand hatte aber noch keine Bewegung: der Bestand stand
-- in „lager“, die Summe war 0 – und die erste Entnahme scheiterte mit
-- „Der Bestand darf nicht negativ werden“. Dasselbe passierte, wenn jemand den
-- Bestand im Artikel bearbeitete.
--
-- Ab jetzt ohne Ausnahme: wird ein Bestand von Hand gesetzt, bucht die Datenbank
-- die fehlende Bewegung selbst – beim Anlegen „Anfangsbestand“ (Zugang), beim
-- Ändern „Korrektur“ (nach unten als Abgang mit dem Grund „Korrektur“).
-- Nichts wird mehr still überschrieben, und jede Zahl hat einen Beleg.
--
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

-- 1. Negative Bestände, die durch direktes Eintragen entstanden sein können,
--    auf 0 setzen – ein Lager kann keine Minusbestände haben.
update public.lager set bestand = 0 where bestand < 0;

-- 2. Artikel, die zwischen 017 und 018 ohne jede Bewegung entstanden sind,
--    bekommen ihren Bestand als „Anfangsbestand“ nachgebucht.
insert into public.lager_bewegungen(betrieb_id, lager_id, art, menge, grund)
select l.betrieb_id, l.id, 'zugang', l.bestand, 'Anfangsbestand'
  from public.lager l
 where l.bestand > 0
   and not exists (select 1 from public.lager_bewegungen b where b.lager_id = l.id);

-- 3. Wo der gespeicherte Bestand von der Summe der Bewegungen abweicht (weil er
--    vor dieser Migration direkt gesetzt wurde), wird die Differenz als
--    Korrektur gebucht. Der angezeigte Bestand bleibt dabei, wie er ist.
insert into public.lager_bewegungen(betrieb_id, lager_id, art, menge, grund)
select l.betrieb_id, l.id,
       case when l.bestand > s.stand then 'korrektur' else 'abgang' end,
       abs(l.bestand - s.stand), 'Korrektur'
  from public.lager l
  join (select lager_id, sum(case when art = 'abgang' then -menge else menge end) as stand
          from public.lager_bewegungen
         group by lager_id) s on s.lager_id = l.id
 where l.bestand <> s.stand;

-- 4. Ab jetzt bucht die Datenbank mit, wenn jemand den Bestand selbst setzt.
--    Läuft das Nachziehen des Bestands (Trigger aus 017), stimmen Bestand und
--    Summe überein – dann wird nichts gebucht und die Rekursion endet hier.
create or replace function public.lager_bestand_bewegen() returns trigger
language plpgsql security definer set search_path = public as $$
declare stand numeric; unterschied numeric;
begin
  select coalesce(sum(case when art = 'abgang' then -menge else menge end), 0)
    into stand from public.lager_bewegungen where lager_id = new.id;

  unterschied := coalesce(new.bestand, 0) - stand;
  if unterschied = 0 then return new; end if;

  if coalesce(new.bestand, 0) < 0 then
    raise exception 'Der Bestand darf nicht negativ werden.';
  end if;

  insert into public.lager_bewegungen(betrieb_id, lager_id, art, menge, grund)
  values (new.betrieb_id, new.id,
          case when unterschied > 0 and tg_op = 'INSERT' then 'zugang'
               when unterschied > 0 then 'korrektur'
               else 'abgang' end,
          abs(unterschied),
          case when tg_op = 'INSERT' then 'Anfangsbestand' else 'Korrektur' end);
  return new;
end $$;

drop trigger if exists lager_bestand_bewegen on public.lager;
create trigger lager_bestand_bewegen after insert or update of bestand on public.lager
  for each row execute function public.lager_bestand_bewegen();
