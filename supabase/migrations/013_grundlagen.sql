-- =====================================================================
-- 013 – Modul I „Grundlagen“
-- Editionen und Zusatzmodule, Funktions-Flags, Schnittstellen-Register,
-- unveränderbares Änderungsprotokoll, Verfahrensdokumentation,
-- dazu Härtung: Nummernkreis je Rolle, Zahlungsobergrenze,
-- Kundenanlage nur mit Vertriebsrecht, Absender im Verlauf.
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

-- ---------- 1. Betrieb: Art, Edition, Zusatzmodule ----------
-- art: handwerk | hausverwaltung | makler – bestimmt die Oberfläche
-- edition: start | pro – bestimmt die Funktions-Flags
-- modul: gekaufte Zusatzmodule (hausverwaltung, fristen, makler)
alter table public.betriebe add column if not exists art text;
update public.betriebe
   set art = case when coalesce(gewerk, '') = 'Hausverwaltung' then 'hausverwaltung' else 'handwerk' end
 where art is null;
alter table public.betriebe alter column art set default 'handwerk';
alter table public.betriebe alter column art set not null;
do $$ begin
  alter table public.betriebe add constraint betriebe_art check (art in ('handwerk','hausverwaltung','makler'));
exception when duplicate_object then null; end $$;

alter table public.betriebe add column if not exists edition text not null default 'pro';
do $$ begin
  alter table public.betriebe add constraint betriebe_edition check (edition in ('start','pro'));
exception when duplicate_object then null; end $$;

alter table public.betriebe add column if not exists modul text[] not null default '{}';

-- ---------- 2. Funktionen (eine Liste für Datenbank, App und CI) ----------
create table if not exists public.funktionen (
  id text primary key,
  titel text not null,
  ab_edition text not null default 'pro' check (ab_edition in ('start','pro')),
  modul text,
  beschreibung text
);
alter table public.funktionen enable row level security;
drop policy if exists funktionen_lesen on public.funktionen;
create policy funktionen_lesen on public.funktionen for select to authenticated using (true);
revoke all on public.funktionen from anon, authenticated;
grant select on public.funktionen to authenticated;

insert into public.funktionen(id, titel, ab_edition, modul, beschreibung) values
  ('kunden',              'Kunden und Kundenakte',            'start', null, 'Kontakte, Objekte, Historie, Dokumente'),
  ('anfragen',            'Anfragen',                         'start', null, 'Anfragen aus allen Kanälen an einer Stelle'),
  ('angebote',            'Angebote',                         'start', null, 'Angebote mit Positionen, Vorlagen, PDF'),
  ('auftraege',           'Aufträge',                         'start', null, 'Vom Angebot zum Auftrag'),
  ('termine',             'Termine und Kalender',             'start', null, 'Einfacher Kalender'),
  ('berichte',            'Regie- und Bautagesberichte',      'start', null, 'Berichte mit Unterschrift'),
  ('fotos',               'Fotos und Abnahme am Handy',       'start', null, 'Fotos, Abnahmeprotokoll, Unterschrift'),
  ('rechnungen',          'Rechnungen',                       'start', null, 'Rechnungen, Abschläge, Storno'),
  ('e_rechnung',          'E-Rechnung (ZUGFeRD, XRechnung)',  'start', null, 'Ausstellen und empfangen'),
  ('zahlungserinnerung',  'Zahlungserinnerung',               'start', null, 'Erinnerungen und Mahnstufen'),
  ('datev',               'DATEV-Export',                     'start', null, 'Übergabe an den Steuerberater'),
  ('export',              'Datenexport',                      'start', null, 'Jederzeit alles herunterladen'),
  ('nachfassen',          'Automatisches Nachfassen',         'pro',   null, 'Erinnerungen nach Zeitplan'),
  ('ki_vorsortierung',    'KI-Vorprüfung der Anfragen',       'pro',   null, 'Gewerk, Dringlichkeit, fehlende Angaben'),
  ('kundenportal',        'Kundenportal',                     'pro',   null, 'Kunde sieht Stand, Termine, Dokumente'),
  ('plantafel',           'Plantafel',                        'pro',   null, 'Mitarbeiter, Fahrzeuge, Konflikte'),
  ('montagekraefte',      'Montagekräfte',                    'pro',   null, 'Weitere Nutzer mit Montage-Ansicht'),
  ('automatisierungen',   'Automatisierungen',                'pro',   null, 'Abläufe mit Freigabe'),
  ('anbindungen',         'Anbindungen',                      'pro',   null, 'Lexware, sevDesk, Kalender, Postfach'),
  ('betreuung',           'Persönliche Betreuung',            'pro',   null, 'Einrichtung und Hilfe durch Kundario'),
  ('hausverwaltung',      'Hausverwaltung und Mieter-Meldung','pro',   'hausverwaltung', 'Objekte, Meldungen, Vergabe an Handwerker'),
  ('fristen',             'Fristen-Service',                  'pro',   'fristen',        'Fristen je Objekt mit Erinnerung und Nachweis'),
  ('makler',              'Makler-Bereich',                   'pro',   'makler',         'Objektaufnahme und Handwerkervermittlung')
on conflict (id) do update
  set titel = excluded.titel, ab_edition = excluded.ab_edition,
      modul = excluded.modul, beschreibung = excluded.beschreibung;

-- Ist eine Funktion für diesen Betrieb freigeschaltet?
-- Zusatzmodule müssen gekauft sein (auch in Pro). Start-Funktionen gelten immer.
create or replace function public.hat_funktion(p_betrieb uuid, p_funktion text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case
             when f.modul is not null then f.modul = any (coalesce(b.modul, '{}'))
             when f.ab_edition = 'start' then true
             when b.edition = 'pro' then true
             else false
           end
    from public.betriebe b
    join public.funktionen f on f.id = p_funktion
    where b.id = p_betrieb
  ), false);
$$;
revoke all on function public.hat_funktion(uuid, text) from public, anon;
grant execute on function public.hat_funktion(uuid, text) to authenticated;

-- ---------- 3. Schnittstellen-Register ----------
-- Nur Einstellungen und Zustand. Geheimnisse stehen weiterhin ausschließlich in
-- „schnittstellen“ (Migration 010) bzw. in den Supabase-Geheimnissen.
create table if not exists public.integrationen (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  anbieter text not null check (length(trim(anbieter)) > 1),
  art text not null default 'schnittstelle'
    check (art in ('schnittstelle','bank','steuer','email','grosshandel','ki','kalender')),
  status text not null default 'aus' check (status in ('aus','verbunden','fehler','wartet')),
  einstellungen jsonb not null default '{}'::jsonb,
  letzter_lauf timestamptz,
  fehler text,
  created_at timestamptz not null default now(),
  unique (betrieb_id, anbieter)
);
create index if not exists integrationen_betrieb on public.integrationen(betrieb_id);
alter table public.integrationen enable row level security;
drop policy if exists integrationen_lesen on public.integrationen;
drop policy if exists integrationen_gf on public.integrationen;
create policy integrationen_lesen on public.integrationen for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy integrationen_gf on public.integrationen for all to authenticated
  using (public.rolle_in(betrieb_id) = 'gf') with check (public.rolle_in(betrieb_id) = 'gf');
grant select, insert, update, delete on public.integrationen to authenticated;

-- ---------- 4. Änderungsprotokoll (unveränderbar) ----------
-- Absichtlich ohne Fremdschlüssel auf betriebe: das Protokoll muss auch dann
-- erhalten bleiben, wenn ein Betrieb gelöscht wird (Aufbewahrung, GoBD Rz 151–155).
create table if not exists public.aenderungsprotokoll (
  id bigint generated always as identity primary key,
  betrieb_id uuid not null,
  user_id uuid,
  tabelle text not null,
  datensatz_id uuid,
  aktion text not null check (aktion in ('neu','aendern','loeschen')),
  vorher jsonb,
  nachher jsonb,
  created_at timestamptz not null default now()
);
create index if not exists aenderungsprotokoll_betrieb on public.aenderungsprotokoll(betrieb_id, created_at desc);
create index if not exists aenderungsprotokoll_datensatz on public.aenderungsprotokoll(tabelle, datensatz_id);

create or replace function public.protokoll_unveraenderlich() returns trigger
language plpgsql as $$
begin
  raise exception 'Das Änderungsprotokoll ist unveränderbar.';
end $$;
drop trigger if exists aenderungsprotokoll_schutz on public.aenderungsprotokoll;
create trigger aenderungsprotokoll_schutz
  before update or delete on public.aenderungsprotokoll
  for each row execute function public.protokoll_unveraenderlich();

alter table public.aenderungsprotokoll enable row level security;
drop policy if exists protokoll_lesen on public.aenderungsprotokoll;
create policy protokoll_lesen on public.aenderungsprotokoll for select to authenticated
  using (public.darf_finanzen(betrieb_id));
revoke all on public.aenderungsprotokoll from anon, authenticated;
grant select on public.aenderungsprotokoll to authenticated;

-- Schreibt je Änderung nur die betroffenen Felder (kein vollständiges Abbild).
-- Unterschriften und Logos werden ausgelassen (Datensparsamkeit, Größe).
create or replace function public.protokollieren() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_betrieb uuid;
  v_id uuid;
  v_aktion text;
  v_alt jsonb;
  v_neu jsonb;
begin
  if tg_op = 'DELETE' then
    v_betrieb := (to_jsonb(old) ->> 'betrieb_id')::uuid;
    v_id := (to_jsonb(old) ->> 'id')::uuid;
    v_aktion := 'loeschen';
    v_alt := to_jsonb(old) - 'unterschrift' - 'logo';
    v_neu := null;
  elsif tg_op = 'UPDATE' then
    v_betrieb := (to_jsonb(new) ->> 'betrieb_id')::uuid;
    v_id := (to_jsonb(new) ->> 'id')::uuid;
    v_aktion := 'aendern';
    select coalesce(jsonb_object_agg(o.k, o.wert), '{}'::jsonb),
           coalesce(jsonb_object_agg(o.k, n.wert), '{}'::jsonb)
      into v_alt, v_neu
      from (select key as k, value as wert from jsonb_each(to_jsonb(old))
             where key not in ('unterschrift', 'logo')) o
      join (select key as k, value as wert from jsonb_each(to_jsonb(new))) n on n.k = o.k
     where n.wert is distinct from o.wert;
    if v_neu is null or v_neu = '{}'::jsonb then
      return new;                                   -- nichts geändert: kein Eintrag
    end if;
  else
    v_betrieb := (to_jsonb(new) ->> 'betrieb_id')::uuid;
    v_id := (to_jsonb(new) ->> 'id')::uuid;
    v_aktion := 'neu';
    v_alt := null;
    v_neu := to_jsonb(new) - 'unterschrift' - 'logo';
  end if;
  insert into public.aenderungsprotokoll(betrieb_id, user_id, tabelle, datensatz_id, aktion, vorher, nachher)
  values (v_betrieb, auth.uid(), tg_table_name, v_id, v_aktion, v_alt, v_neu);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['kunden','angebote','auftraege','rechnungen','berichte','zahlungen','belege','fristen','objekte'] loop
    execute format('drop trigger if exists aenderung_protokollieren on public.%I', t);
    execute format('create trigger aenderung_protokollieren after insert or update or delete on public.%I for each row execute function public.protokollieren()', t);
  end loop;
end $$;

-- ---------- 5. Verfahrensdokumentation (versioniert) ----------
create table if not exists public.verfahrensdoku (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid references public.betriebe(id) on delete cascade,
  version text not null,
  titel text not null,
  inhalt text not null,
  gueltig_ab date not null default current_date,
  created_at timestamptz not null default now(),
  unique (betrieb_id, version)
);
create unique index if not exists verfahrensdoku_allgemein_version
  on public.verfahrensdoku(version) where betrieb_id is null;
alter table public.verfahrensdoku enable row level security;
drop policy if exists verfahrensdoku_lesen on public.verfahrensdoku;
create policy verfahrensdoku_lesen on public.verfahrensdoku for select to authenticated
  using (betrieb_id is null or public.ist_mitglied(betrieb_id));
revoke all on public.verfahrensdoku from anon, authenticated;
grant select on public.verfahrensdoku to authenticated;

insert into public.verfahrensdoku(betrieb_id, version, titel, inhalt)
select null, '1.0', 'Kundario – Verfahrensdokumentation (Entwurf)', $doc$
[PRÜFEN: Dieser Entwurf muss vor dem ersten echten Kunden fachlich geprüft werden.
Er ist keine Rechtsberatung und kein Testat.]

1. Zweck und Geltungsbereich
   Diese Dokumentation beschreibt, wie Kundario Daten verarbeitet, die für die
   Buchführung und die Nachweispflichten der Betriebe relevant sind.

2. Verwendete Systeme
   - Kundario (Browser-Anwendung, gehostet als statische Dateien)
   - PostgreSQL-Datenbank mit Row-Level-Security (Supabase, Region EU)
   - Dateispeicher für Fotos und Dokumente (Supabase Storage, privat je Betrieb)

3. Erfassung
   Eingaben erfolgen ausschließlich durch angemeldete Nutzer oder über
   freigegebene Links (Kundenportal, Mieter-Meldung). Jeder Datensatz trägt den
   Betrieb, zu dem er gehört.

4. Unveränderbarkeit
   Gestellte Rechnungen sind gesperrt (Trigger rechnung_festschreiben).
   Unterschriebene Berichte sind gesperrt (Trigger bericht_festschreiben).
   Korrekturen erfolgen ausschließlich per Storno- oder Korrekturrechnung.
   Das Änderungsprotokoll (Tabelle aenderungsprotokoll) ist unveränderbar.

5. Protokollierung
   Jede Anlage, Änderung und Löschung in Kunden, Angeboten, Aufträgen,
   Rechnungen, Berichten, Zahlungen, Belegen, Fristen und Objekten wird mit
   Zeitpunkt, Nutzer, geänderten Feldern und altem/neuem Wert festgehalten.

6. Aufbewahrung und Export
   Jeder Betrieb kann seine Daten jederzeit vollständig exportieren.
   Aufbewahrungsfristen richten sich nach den gesetzlichen Vorgaben des Betriebs.

7. Zugriff
   Zugriff nur für Mitglieder des Betriebs; Finanzdaten nur für
   Geschäftsführung und Büro. Mandantentrennung wird in der Datenbank erzwungen.

8. Änderungen dieser Dokumentation
   Jede Fassung wird mit Version und Gültigkeitsdatum gespeichert; alte Fassungen
   bleiben lesbar.
$doc$
where not exists (select 1 from public.verfahrensdoku where betrieb_id is null and version = '1.0');

-- ---------- 6. Härtung ----------
-- 6a. Edition und Zusatzmodule darf nur Kundario ändern, nicht der Kunde selbst.
create or replace function public.betrieb_edition_schutz() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.edition is distinct from old.edition or new.modul is distinct from old.modul)
     and not public.ist_betreiber() then
    raise exception 'Edition und Zusatzmodule lassen sich nur durch Kundario ändern.';
  end if;
  return new;
end $$;
drop trigger if exists betrieb_edition_schutz on public.betriebe;
create trigger betrieb_edition_schutz before update on public.betriebe
  for each row execute function public.betrieb_edition_schutz();

-- Der Betreiber darf einen Betrieb umstellen (die Richtlinie oben gilt nur für Mitglieder).
drop policy if exists betrieb_aendern_betreiber on public.betriebe;
create policy betrieb_aendern_betreiber on public.betriebe for update to authenticated
  using (public.ist_betreiber()) with check (public.ist_betreiber());

create or replace function public.edition_setzen(p_betrieb uuid, p_edition text, p_modul text[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
declare m text;
begin
  if not public.ist_betreiber() then raise exception 'Nur Kundario kann Edition und Module ändern'; end if;
  if p_edition not in ('start','pro') then raise exception 'Unbekannte Edition'; end if;
  foreach m in array coalesce(p_modul, '{}') loop
    if not exists (select 1 from public.funktionen where modul = m) then
      raise exception 'Unbekanntes Zusatzmodul: %', m;
    end if;
  end loop;
  update public.betriebe set edition = p_edition, modul = coalesce(p_modul, '{}') where id = p_betrieb;
  if not found then raise exception 'Betrieb nicht gefunden'; end if;
end $$;
revoke all on function public.edition_setzen(uuid, text, text[]) from public, anon;
grant execute on function public.edition_setzen(uuid, text, text[]) to authenticated;

-- 6b. Nummernkreis: Angebots-, Auftrags- und Rechnungsnummern nur mit Vertriebsrecht.
-- Regieberichte darf jede Montagekraft nummerieren.
create or replace function public.naechste_nr(p_betrieb uuid, p_art text)
returns text language plpgsql security definer set search_path = public as $$
declare jahr text := to_char(now(), 'YYYY'); schluessel text; n int;
begin
  if not public.ist_mitglied(p_betrieb) then raise exception 'Kein Zugriff'; end if;
  if p_art not in ('AN','AU','RB','RE') then raise exception 'Unbekannte Nummernart'; end if;
  if p_art <> 'RB' and not public.darf_vertrieb(p_betrieb) then
    raise exception 'Für Nummern dieser Art fehlt die Berechtigung';
  end if;
  schluessel := p_art || '-' || jahr;
  update public.betriebe set zaehler = jsonb_set(zaehler, array[schluessel], to_jsonb(coalesce((zaehler->>schluessel)::int, 0) + 1))
    where id = p_betrieb returning (zaehler->>schluessel)::int into n;
  return p_art || '-' || jahr || '-' || lpad(n::text, 4, '0');
end $$;

-- 6c. Zahlung: nie mehr als der Rechnungsbetrag, nie auf eine fremde Rechnung.
create or replace function public.zahlung_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rechnungen; bezahlt numeric;
begin
  select * into r from public.rechnungen where id = new.rechnung_id;
  if not found then raise exception 'Rechnung nicht gefunden.'; end if;
  if r.betrieb_id <> new.betrieb_id then raise exception 'Die Rechnung gehört zu einem anderen Betrieb.'; end if;
  select coalesce(sum(betrag), 0) into bezahlt
    from public.zahlungen where rechnung_id = new.rechnung_id and id <> new.id;
  if bezahlt + new.betrag > r.brutto + 0.01 then
    raise exception 'Die Zahlung ist größer als der offene Betrag (offen: % €).',
      to_char(greatest(r.brutto - bezahlt, 0), 'FM999999990.00');
  end if;
  return new;
end $$;
drop trigger if exists zahlung_pruefen on public.zahlungen;
create trigger zahlung_pruefen before insert or update on public.zahlungen
  for each row execute function public.zahlung_pruefen();

-- 6d. Kunden werden im Vertrieb angelegt (Geschäftsführung, Büro, Außendienst),
--     nicht von Montagekräften. Lesen bleibt für alle Mitglieder erlaubt.
drop policy if exists mitglied_neu on public.kunden;
create policy mitglied_neu on public.kunden for insert to authenticated
  with check (public.darf_vertrieb(betrieb_id));

-- 6e. Verlauf: der Absender kommt aus der Anmeldung, nicht aus dem Browser.
create or replace function public.verlauf_absender() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then new.user_id := auth.uid(); end if;
  return new;
end $$;
drop trigger if exists verlauf_absender on public.verlauf;
create trigger verlauf_absender before insert on public.verlauf
  for each row execute function public.verlauf_absender();

-- 6f. Neuer Betrieb: Art ergibt sich aus dem Gewerk.
create or replace function public.betrieb_anlegen(p_name text, p_gewerk text, p_inhaber text)
returns uuid language plpgsql security definer set search_path = public as $$
declare b uuid; e text;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  if exists (select 1 from public.mitglieder where user_id = auth.uid()) then raise exception 'Sie gehören bereits zu einem Betrieb'; end if;
  select email into e from auth.users where id = auth.uid();
  insert into public.betriebe(name, gewerk, inhaber, email, art)
  values (trim(p_name), p_gewerk, p_inhaber, e,
          case when coalesce(p_gewerk, '') = 'Hausverwaltung' then 'hausverwaltung' else 'handwerk' end)
  returning id into b;
  insert into public.mitglieder(betrieb_id, user_id, rolle, name, email)
  values (b, auth.uid(), 'gf', coalesce(nullif(trim(p_inhaber), ''), e), e);
  return b;
end $$;
