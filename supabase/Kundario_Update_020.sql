-- =====================================================================
-- 020 – Baustellendokumentation, Kolonnen und Arbeitszeitkonto
-- Bautagesberichte und Mängel bleiben je Betrieb getrennt; Kolonnenmitgliedschaft
-- kann nur die Geschäftsführung oder das Büro verwalten. Mehrfach ausführbar.
-- =====================================================================

-- Wochenziel je Mitarbeiter. Der Saldo ist eine Orientierung, keine Lohnabrechnung.
alter table public.mitglieder
  add column if not exists wochenstunden_soll numeric(4,2) not null default 40;
do $$ begin
  alter table public.mitglieder add constraint mitglieder_wochenstunden_soll
    check (wochenstunden_soll between 0 and 60);
exception when duplicate_object then null;
end $$;

-- Arbeitszeit und Fahrzeit sind getrennte Arten; Pausen bleiben wie bisher Minuten.
alter table public.zeiten add column if not exists art text not null default 'arbeit';
do $$ begin
  alter table public.zeiten add constraint zeiten_art
    check (art in ('arbeit','fahrt'));
exception when duplicate_object then null;
end $$;

-- Bautagesbericht erweitert den bestehenden Bericht, ohne Regieberichte umzubauen.
alter table public.berichte add column if not exists art text not null default 'regie';
alter table public.berichte add column if not exists wetter text;
alter table public.berichte add column if not exists temperatur numeric(5,2);
alter table public.berichte add column if not exists anwesende uuid[] not null default '{}';
alter table public.berichte add column if not exists arbeitsstunden numeric(8,2) not null default 0;
alter table public.berichte add column if not exists behinderungen text;
alter table public.berichte add column if not exists lieferungen text;
do $$ begin
  alter table public.berichte add constraint berichte_art
    check (art in ('regie','bautag'));
exception when duplicate_object then null;
end $$;
do $$ begin
  alter table public.berichte add constraint berichte_arbeitsstunden
    check (arbeitsstunden between 0 and 1000);
exception when duplicate_object then null;
end $$;

-- Kolonnen und ihre Mitglieder. Der zusammengesetzte Fremdschlüssel verhindert
-- Verknüpfungen zu Mitarbeitern eines anderen Betriebs.
create table if not exists public.kolonnen (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  aktiv boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, betrieb_id)
);
create unique index if not exists kolonnen_name_betrieb_unique
  on public.kolonnen(betrieb_id, lower(trim(name)));

create table if not exists public.kolonnen_mitglieder (
  betrieb_id uuid not null,
  kolonne_id uuid not null,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (kolonne_id, user_id),
  foreign key (kolonne_id, betrieb_id) references public.kolonnen(id, betrieb_id) on delete cascade,
  foreign key (betrieb_id, user_id) references public.mitglieder(betrieb_id, user_id) on delete cascade
);

alter table public.termine add column if not exists kolonne_id uuid;
do $$ begin
  alter table public.termine add constraint termine_kolonne_betrieb_fk
    foreign key (kolonne_id, betrieb_id) references public.kolonnen(id, betrieb_id);
exception when duplicate_object then null;
end $$;

-- Mängel bleiben als einzelne Vorgänge mit Frist, Status und Fotopfaden erhalten.
create unique index if not exists auftraege_id_betrieb_unique
  on public.auftraege(id, betrieb_id);
create unique index if not exists berichte_id_betrieb_unique
  on public.berichte(id, betrieb_id);
create table if not exists public.maengel (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  auftrag_id uuid,
  bericht_id uuid,
  titel text not null check (length(trim(titel)) between 1 and 200),
  ort text,
  beschreibung text not null check (length(trim(beschreibung)) > 0),
  frist date,
  status text not null default 'offen' check (status in ('offen','in_arbeit','behoben')),
  fotos text[] not null default '{}',
  behoben_at timestamptz,
  erstellt_von uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (auftrag_id, betrieb_id) references public.auftraege(id, betrieb_id) on delete set null (auftrag_id),
  foreign key (bericht_id, betrieb_id) references public.berichte(id, betrieb_id) on delete set null (bericht_id)
);
create index if not exists maengel_betrieb_status on public.maengel(betrieb_id, status, frist);

-- Zugriff: alle Mitglieder lesen; nur Büro/Geschäftsführung verwalten Kolonnen.
alter table public.kolonnen enable row level security;
drop policy if exists kolonnen_lesen on public.kolonnen;
drop policy if exists kolonnen_verwalten on public.kolonnen;
create policy kolonnen_lesen on public.kolonnen for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy kolonnen_verwalten on public.kolonnen for all to authenticated
  using (public.darf_finanzen(betrieb_id)) with check (public.darf_finanzen(betrieb_id));

alter table public.kolonnen_mitglieder enable row level security;
drop policy if exists kolonnen_mitglieder_lesen on public.kolonnen_mitglieder;
drop policy if exists kolonnen_mitglieder_verwalten on public.kolonnen_mitglieder;
create policy kolonnen_mitglieder_lesen on public.kolonnen_mitglieder for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy kolonnen_mitglieder_verwalten on public.kolonnen_mitglieder for all to authenticated
  using (public.darf_finanzen(betrieb_id)) with check (public.darf_finanzen(betrieb_id));

alter table public.maengel enable row level security;
drop policy if exists maengel_lesen on public.maengel;
drop policy if exists maengel_neu on public.maengel;
drop policy if exists maengel_aendern on public.maengel;
drop policy if exists maengel_loeschen on public.maengel;
create policy maengel_lesen on public.maengel for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy maengel_neu on public.maengel for insert to authenticated
  with check (public.ist_mitglied(betrieb_id));
create policy maengel_aendern on public.maengel for update to authenticated
  using (public.ist_mitglied(betrieb_id)) with check (public.ist_mitglied(betrieb_id));
create policy maengel_loeschen on public.maengel for delete to authenticated
  using (public.darf_finanzen(betrieb_id));

grant select, insert, update, delete on public.kolonnen, public.kolonnen_mitglieder to authenticated;
grant select, insert, update, delete on public.maengel to authenticated;
