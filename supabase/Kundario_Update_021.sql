-- =====================================================================
-- 021 – Mieter-Meldungen per QR am Objekt
-- Öffentliche Links erlauben nur das Einreichen kurzer Meldungen; die Daten
-- bleiben für Mitglieder der jeweiligen Hausverwaltung getrennt. Mehrfach ausführbar.
-- =====================================================================

alter table public.objekte
  add column if not exists mieter_melde_token text default encode(gen_random_bytes(18), 'hex');
update public.objekte
  set mieter_melde_token = encode(gen_random_bytes(18), 'hex')
  where mieter_melde_token is null;
alter table public.objekte
  alter column mieter_melde_token set default encode(gen_random_bytes(18), 'hex');
alter table public.objekte
  alter column mieter_melde_token set not null;
create unique index if not exists objekte_mieter_melde_token_unique
  on public.objekte(mieter_melde_token);
create unique index if not exists objekte_id_betrieb_unique
  on public.objekte(id, betrieb_id);

create table if not exists public.mieter_meldungen (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  objekt_id uuid not null,
  titel text not null check (length(trim(titel)) between 3 and 160),
  ort text check (ort is null or length(ort) <= 120),
  beschreibung text not null check (length(trim(beschreibung)) between 3 and 3000),
  status text not null default 'neu' check (status in ('neu','in_arbeit','erledigt')),
  bearbeitet_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (objekt_id, betrieb_id) references public.objekte(id, betrieb_id) on delete cascade
);
create index if not exists mieter_meldungen_objekt_zeit
  on public.mieter_meldungen(betrieb_id, objekt_id, created_at desc);

alter table public.mieter_meldungen enable row level security;
drop policy if exists mieter_meldungen_lesen on public.mieter_meldungen;
drop policy if exists mieter_meldungen_aendern on public.mieter_meldungen;
create policy mieter_meldungen_lesen on public.mieter_meldungen for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy mieter_meldungen_aendern on public.mieter_meldungen for update to authenticated
  using (public.darf_finanzen(betrieb_id)) with check (public.darf_finanzen(betrieb_id));
grant select, update on public.mieter_meldungen to authenticated;

-- Öffentliche Ausgabe nur des Objektnamens und Hausverwaltungsnamens; keine Adressen.
create or replace function public.portal_mieter_objekt(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'objekt', jsonb_build_object('name', o.name),
    'betrieb', jsonb_build_object('name', b.name)
  )
  from public.objekte o
  join public.betriebe b on b.id = o.betrieb_id
  where o.mieter_melde_token = p_token and length(coalesce(p_token, '')) >= 24;
$$;

-- Kein Name, keine Telefonnummer und keine IP werden gespeichert. Pro Objekt sind
-- höchstens zehn Meldungen je zehn Minuten möglich; die Objektsperre serialisiert Zähler.
create or replace function public.portal_mieter_meldung_einreichen(
  p_token text, p_titel text, p_ort text, p_beschreibung text
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_objekt public.objekte;
  v_anzahl integer;
  v_id uuid;
begin
  if length(coalesce(p_token, '')) < 24 then raise exception 'Melde-Link ungültig'; end if;
  select * into v_objekt
    from public.objekte
    where mieter_melde_token = p_token
    for update;
  if not found then raise exception 'Melde-Link ungültig'; end if;
  if length(trim(coalesce(p_titel, ''))) not between 3 and 160
     or length(coalesce(p_ort, '')) > 120
     or length(trim(coalesce(p_beschreibung, ''))) not between 3 and 3000 then
    raise exception 'Bitte Betreff und eine kurze Beschreibung angeben; die Angaben sind zu lang oder zu kurz.';
  end if;
  select count(*) into v_anzahl
    from public.mieter_meldungen
    where objekt_id = v_objekt.id and created_at > now() - interval '10 minutes';
  if v_anzahl >= 10 then raise exception 'Für dieses Objekt sind gerade viele Meldungen eingegangen. Bitte später erneut versuchen oder die Hausverwaltung anrufen.'; end if;
  insert into public.mieter_meldungen(betrieb_id, objekt_id, titel, ort, beschreibung)
    values (v_objekt.betrieb_id, v_objekt.id, trim(p_titel), nullif(trim(coalesce(p_ort, '')), ''), trim(p_beschreibung))
    returning id into v_id;
  return v_id;
end $$;

create or replace function public.mieter_melde_token_erneuern(p_objekt uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_betrieb uuid;
  v_token text;
begin
  select betrieb_id into v_betrieb from public.objekte where id = p_objekt for update;
  if not found or not coalesce(public.darf_finanzen(v_betrieb), false) then
    raise exception 'Nur Geschäftsführung oder Büro dürfen den QR-Link erneuern';
  end if;
  update public.objekte
    set mieter_melde_token = encode(gen_random_bytes(18), 'hex')
    where id = p_objekt
    returning mieter_melde_token into v_token;
  return v_token;
end $$;

revoke all on function public.portal_mieter_objekt(text),
  public.portal_mieter_meldung_einreichen(text, text, text, text),
  public.mieter_melde_token_erneuern(uuid) from public, anon;
grant execute on function public.portal_mieter_objekt(text),
  public.portal_mieter_meldung_einreichen(text, text, text, text) to anon, authenticated;
grant execute on function public.mieter_melde_token_erneuern(uuid) to authenticated;
