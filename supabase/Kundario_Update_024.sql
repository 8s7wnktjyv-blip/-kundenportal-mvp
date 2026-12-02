-- 024: Paket am Betrieb (Start/Pro), Rückruf-Wunsch an der Anfrage, Zahlungslink an der Rechnung.
-- Mehrfach ausführbar, ohne Datenverlust: bestehende Betriebe bleiben Pro.
-- Das Paket ändert nur der Betreiber (service_role), nie der Betrieb selbst.
-- Einspielen macht Dominik (docs/ENTSCHEIDUNGEN.md E-086 bis E-094).

alter table public.betriebe add column if not exists paket text not null default 'pro';
alter table public.betriebe drop constraint if exists betriebe_paket_pruefen;
alter table public.betriebe add constraint betriebe_paket_pruefen check (paket in ('start', 'pro'));

alter table public.anfragen add column if not exists rueckruf boolean not null default false;
alter table public.anfragen add column if not exists rueckruf_zeitfenster text;

alter table public.rechnungen add column if not exists zahlungslink text;
alter table public.rechnungen add column if not exists zahlungslink_aktiv boolean not null default false;

-- Paket setzen: nur der Betreiber. Die Ausführungsrechte für Betriebe werden entzogen.
create or replace function public.betrieb_paket_setzen(p_betrieb uuid, p_paket text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare b public.betriebe;
begin
  if p_paket not in ('start', 'pro') then raise exception 'Unbekanntes Paket: %', p_paket; end if;
  update public.betriebe set paket = p_paket where id = p_betrieb returning * into b;
  if b.id is null then raise exception 'Betrieb nicht gefunden'; end if;
  return b.paket;
end $$;

revoke all on function public.betrieb_paket_setzen(uuid, text) from public;
revoke all on function public.betrieb_paket_setzen(uuid, text) from anon;
revoke all on function public.betrieb_paket_setzen(uuid, text) from authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.betrieb_paket_setzen(uuid, text) to service_role';
  end if;
end $$;

-- Rückruf-Wunsch über den Anfrage-Link (ohne Anmeldung), gehört zur zuletzt
-- eingegangenen Anfrage dieses Betriebs (innerhalb von 10 Minuten).
create or replace function public.anfrage_rueckruf_setzen(p_token text, p_rueckruf boolean, p_zeitfenster text default null)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare b public.betriebe; a public.anfragen;
begin
  if p_token is null or length(btrim(p_token)) < 24 then return false; end if;
  if p_rueckruf is not true then return false; end if;
  select * into b from public.betriebe where anfrage_token = btrim(p_token) and gewerk is distinct from 'Hausverwaltung';
  if b.id is null then return false; end if;
  select * into a from public.anfragen where betrieb_id = b.id and created_at > now() - interval '10 minutes'
    order by created_at desc limit 1;
  if a.id is null then return false; end if;
  update public.anfragen
    set rueckruf = true,
        rueckruf_zeitfenster = nullif(btrim(coalesce(p_zeitfenster, '')), '')
    where id = a.id;
  return true;
end $$;

grant execute on function public.anfrage_rueckruf_setzen(text, boolean, text) to anon, authenticated;

-- Zahlungslink bleibt vorbereitet: bestehende Rechnungen sind nicht freigegeben.
update public.rechnungen set zahlungslink_aktiv = false where zahlungslink_aktiv is null;
