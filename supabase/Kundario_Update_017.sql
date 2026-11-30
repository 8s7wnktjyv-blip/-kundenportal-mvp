-- =====================================================================
-- 017 – Modul E Teil 1: Lager mit Bewegungen
--
-- Bisher stand der Bestand als Zahl in „lager“ und wurde in der Oberfläche
-- überschrieben. Wer sich vertippt, hat einen falschen Bestand – und niemand
-- kann sagen, wo die Ware geblieben ist. Ab jetzt ist der Bestand die Summe
-- der Bewegungen: jede Zu- und Abgabe wird gebucht, mit Grund und Auftrag.
--
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

create table if not exists public.lager_bewegungen (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  lager_id uuid not null references public.lager(id) on delete cascade,
  art text not null check (art in ('zugang','abgang','korrektur')),
  menge numeric(12,2) not null check (menge <> 0),
  grund text,
  auftrag_id uuid references public.auftraege(id) on delete set null,
  beleg text,
  erstellt_von uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists lager_bewegungen_lager on public.lager_bewegungen(lager_id, created_at desc);
create index if not exists lager_bewegungen_betrieb on public.lager_bewegungen(betrieb_id, created_at desc);
alter table public.lager_bewegungen enable row level security;
drop policy if exists lager_bewegungen_lesen on public.lager_bewegungen;
drop policy if exists lager_bewegungen_neu on public.lager_bewegungen;
create policy lager_bewegungen_lesen on public.lager_bewegungen for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy lager_bewegungen_neu on public.lager_bewegungen for insert to authenticated
  with check (public.ist_mitglied(betrieb_id));
-- Bewegungen werden nicht geändert und nicht gelöscht (Nachvollziehbarkeit).
revoke update, delete on public.lager_bewegungen from anon, authenticated;
grant select, insert on public.lager_bewegungen to authenticated;

-- Bestand immer die Summe der Bewegungen halten.
create or replace function public.lager_bestand_nachziehen() returns trigger
language plpgsql security definer set search_path = public as $$
declare stand numeric; verfuegbar numeric;
begin
  select coalesce(sum(case when art = 'abgang' then -menge else menge end), 0)
    into stand from public.lager_bewegungen where lager_id = new.lager_id;
  if stand < 0 then
    verfuegbar := stand - (case when new.art = 'abgang' then -new.menge else new.menge end);
    raise exception 'Der Bestand darf nicht negativ werden (% vorhanden).', to_char(verfuegbar, 'FM999999990.##');
  end if;
  update public.lager set bestand = stand where id = new.lager_id and betrieb_id = new.betrieb_id;
  if not found then raise exception 'Lagerartikel gehört nicht zu diesem Betrieb'; end if;
  return new;
end $$;
drop trigger if exists lager_bestand_nachziehen on public.lager_bewegungen;
create trigger lager_bestand_nachziehen after insert on public.lager_bewegungen
  for each row execute function public.lager_bestand_nachziehen();

-- Buchen: Abgang (Verbrauch auf einer Baustelle) oder Zugang (Wareneingang).
create or replace function public.lager_buchen(
  p_lager uuid, p_art text, p_menge numeric, p_grund text default null,
  p_auftrag uuid default null, p_beleg text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.lager; v numeric;
begin
  select * into l from public.lager where id = p_lager;
  if not found then raise exception 'Lagerartikel nicht gefunden'; end if;
  if not public.ist_mitglied(l.betrieb_id) then raise exception 'Kein Zugriff auf diesen Lagerartikel'; end if;
  if p_art not in ('zugang','abgang','korrektur') then raise exception 'Unbekannte Bewegungsart'; end if;
  if p_menge is null or p_menge = 0 then raise exception 'Bitte eine Menge angeben'; end if;
  if p_menge < 0 then raise exception 'Die Menge muss positiv sein – die Art bestimmt die Richtung'; end if;
  if p_art = 'abgang' and p_auftrag is not null then
    if not exists (select 1 from public.auftraege a where a.id = p_auftrag and a.betrieb_id = l.betrieb_id) then
      raise exception 'Der Auftrag gehört nicht zu diesem Betrieb';
    end if;
  end if;

  insert into public.lager_bewegungen(betrieb_id, lager_id, art, menge, grund, auftrag_id, beleg)
  values (l.betrieb_id, l.id, p_art, p_menge, nullif(trim(coalesce(p_grund, '')), ''), p_auftrag, nullif(trim(coalesce(p_beleg, '')), ''));

  select bestand into v from public.lager where id = l.id;
  return jsonb_build_object('lager', l.id, 'bestand', v);
end $$;
revoke all on function public.lager_buchen(uuid, text, numeric, text, uuid, text) from public, anon;
grant execute on function public.lager_buchen(uuid, text, numeric, text, uuid, text) to authenticated;

-- Zwei gleichzeitige Abgänge dürfen den Bestand nicht unter null drücken:
-- die Prüfung im Trigger läuft innerhalb der Transaktion, deshalb wird die
-- Zeile des Lagerartikels vorher gesperrt.
create or replace function public.lager_buchen_sperren() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.lager where id = new.lager_id for update;
  return new;
end $$;
drop trigger if exists lager_buchen_sperren on public.lager_bewegungen;
create trigger lager_buchen_sperren before insert on public.lager_bewegungen
  for each row execute function public.lager_buchen_sperren();

-- Startbestand einmalig übernehmen: der bisher eingetragene Bestand wird zur
-- ersten Bewegung („Anfangsbestand“). Nur, wo noch keine Bewegung existiert –
-- so kann die Migration mehrfach laufen.
insert into public.lager_bewegungen(betrieb_id, lager_id, art, menge, grund)
select l.betrieb_id, l.id, 'zugang', l.bestand, 'Anfangsbestand'
  from public.lager l
 where l.bestand is not null and l.bestand > 0
   and not exists (select 1 from public.lager_bewegungen b where b.lager_id = l.id);
