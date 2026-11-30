-- =====================================================================
-- 016 – Modul D Teil 1: Fristen-Service für Hausverwaltungen
-- Nachweise als eigene Ablage, Erledigen mit Wiedervorlage, Liste der
-- fälligen Fristen für Erinnerungen.
--
-- Grundlage ist Migration 008 (objekte, anlagen, fristen). Ein Objekt gehört
-- zu einer Hausverwaltung (betriebe.gewerk = 'Hausverwaltung').
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

-- ---------- 1. Nachweise (mehrere je Frist) ----------
create table if not exists public.frist_nachweise (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  frist_id uuid not null references public.fristen(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  pfad text not null,
  typ text,
  groesse bigint,
  hochgeladen_von uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists frist_nachweise_frist on public.frist_nachweise(frist_id);
alter table public.frist_nachweise enable row level security;
drop policy if exists mitglied_lesen on public.frist_nachweise;
drop policy if exists mitglied_neu on public.frist_nachweise;
drop policy if exists buero_loeschen on public.frist_nachweise;
create policy mitglied_lesen on public.frist_nachweise for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy mitglied_neu on public.frist_nachweise for insert to authenticated
  with check (public.ist_mitglied(betrieb_id));
create policy buero_loeschen on public.frist_nachweise for delete to authenticated
  using (public.darf_finanzen(betrieb_id));
grant select, insert, delete on public.frist_nachweise to authenticated;

-- Nachweis und Frist müssen zum selben Betrieb gehören.
create or replace function public.nachweis_gleicher_betrieb() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.fristen f
                  where f.id = new.frist_id and f.betrieb_id = new.betrieb_id) then
    raise exception 'Die Frist gehört nicht zu diesem Betrieb';
  end if;
  if tg_table_name = 'frist_nachweise' then
    new.hochgeladen_von := auth.uid();
    new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists nachweis_betrieb on public.frist_nachweise;
create trigger nachweis_betrieb before insert on public.frist_nachweise
  for each row execute function public.nachweis_gleicher_betrieb();

-- ---------- 2. Frist erledigen, mit Wiedervorlage ----------
-- Setzt die Frist auf erledigt, hält Datum und Nachweis fest und legt bei
-- gesetztem Intervall die nächste Frist an. Alles in einer Transaktion:
-- ein Abbruch hinterlässt keine halb erledigte Frist.
create or replace function public.frist_erledigen(p_frist uuid, p_datum date, p_nachweis text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  f public.fristen;
  naechste uuid;
  d date;
begin
  select * into f from public.fristen where id = p_frist;
  if not found then raise exception 'Frist nicht gefunden'; end if;
  if not public.ist_mitglied(f.betrieb_id) then raise exception 'Kein Zugriff auf diese Frist'; end if;
  if f.status = 'erledigt' then raise exception 'Diese Frist ist bereits erledigt.'; end if;
  d := coalesce(p_datum, current_date);

  update public.fristen
     set status = 'erledigt', erledigt_am = d,
         nachweis = coalesce(nullif(trim(coalesce(p_nachweis, '')), ''), nachweis)
   where id = f.id;

  insert into public.verlauf(betrieb_id, bezug_typ, bezug_id, text)
  values (f.betrieb_id, 'frist', f.id, 'Frist erledigt am ' || to_char(d, 'DD.MM.YYYY') || ': ' || f.titel);

  if f.intervall_monate is not null then
    insert into public.fristen(betrieb_id, objekt_id, anlage_id, titel, grundlage, faellig, intervall_monate, status, fachbetrieb, notiz)
    values (f.betrieb_id, f.objekt_id, f.anlage_id, f.titel, f.grundlage, (d + (f.intervall_monate || ' months')::interval)::date,
            f.intervall_monate, 'offen', f.fachbetrieb, f.notiz)
    returning id into naechste;
    insert into public.verlauf(betrieb_id, bezug_typ, bezug_id, text)
    values (f.betrieb_id, 'frist', naechste, 'Nächste Frist aus Wiederholung: ' || f.titel);
  end if;

  return jsonb_build_object('frist', f.id, 'erledigt_am', d, 'naechste', naechste);
end $$;
revoke all on function public.frist_erledigen(uuid, date, text) from public, anon;
grant execute on function public.frist_erledigen(uuid, date, text) to authenticated;

-- ---------- 3. Fällige Fristen für den Morgenbericht ----------
-- Ohne Argument: alles, was in den nächsten 30 Tagen fällig oder überfällig ist.
create or replace function public.fristen_faellig(p_tage int default 30)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x ->> 'faellig'), '[]'::jsonb)
  from (
    select jsonb_build_object(
             'id', f.id, 'titel', f.titel, 'faellig', f.faellig, 'status', f.status,
             'grundlage', f.grundlage, 'objekt', o.name, 'objekt_id', o.id,
             'adresse', concat_ws(' ', o.strasse, o.plz, o.ort),
             'einheiten', o.einheiten, 'fachbetrieb', f.fachbetrieb,
             'ueberfaellig', f.faellig < current_date) as x
    from public.fristen f
    join public.objekte o on o.id = f.objekt_id
    where f.betrieb_id in (select betrieb_id from public.mitglieder where user_id = auth.uid() and aktiv)
      and f.status <> 'erledigt'
      and f.faellig <= current_date + coalesce(p_tage, 30)
  ) s;
$$;
revoke all on function public.fristen_faellig(int) from public, anon;
grant execute on function public.fristen_faellig(int) to authenticated;

-- ---------- 4. Fristen dürfen nicht in der Vergangenheit angelegt werden ----------
-- (eine Frist, die schon überfällig ist, ist zulässig – aber nicht „erledigt“
--  ohne Datum.)
create or replace function public.frist_status_pruefen() returns trigger
language plpgsql as $$
begin
  if new.status = 'erledigt' and new.erledigt_am is null then
    new.erledigt_am := current_date;
  end if;
  if new.status <> 'erledigt' and new.erledigt_am is not null then
    raise exception 'Eine offene Frist darf kein Erledigt-Datum haben.';
  end if;
  return new;
end $$;
drop trigger if exists frist_status_pruefen on public.fristen;
create trigger frist_status_pruefen before insert or update on public.fristen
  for each row execute function public.frist_status_pruefen();
