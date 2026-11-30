-- =====================================================================
-- 015 – Modul F Teil 1: Rechnungsnummer in der Datenbank, Festschreibung,
-- Storno- und Korrekturrechnung.
--
-- Bisher hat der Browser die Rechnungsnummer gezogen. Das ist für die
-- Nachvollziehbarkeit nicht haltbar (GoBD, § 14 UStG): Nummern dürfen nur
-- beim Ausstellen vergeben werden, lückenlos und ohne dass ein Abbruch
-- eine Lücke erzeugt. Entwürfe tragen deshalb „ENTWURF-…“ und bekommen
-- erst beim Stellen eine echte Nummer.
--
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

-- ---------- 1. Verknüpfungen ----------
alter table public.rechnungen add column if not exists storno_von uuid references public.rechnungen(id);
alter table public.rechnungen add column if not exists korrektur_von uuid references public.rechnungen(id);
alter table public.rechnungen add column if not exists storno_grund text;

-- Eine Rechnung darf nur einmal storniert werden.
create unique index if not exists rechnungen_storno_einmal
  on public.rechnungen(storno_von) where storno_von is not null;
create index if not exists rechnungen_storno_von on public.rechnungen(storno_von);

-- Die Verknüpfung ist nach dem Stellen unveränderlich.
create or replace function public.rechnung_verknuepfung_schutz() returns trigger
language plpgsql as $$
begin
  if old.status <> 'entwurf'
     and (new.storno_von is distinct from old.storno_von
          or new.korrektur_von is distinct from old.korrektur_von) then
    raise exception 'Die Verknüpfung einer gestellten Rechnung ist festgeschrieben.';
  end if;
  return new;
end $$;
drop trigger if exists rechnung_verknuepfung_schutz on public.rechnungen;
create trigger rechnung_verknuepfung_schutz before update on public.rechnungen
  for each row execute function public.rechnung_verknuepfung_schutz();

-- ---------- 2. Rechnung stellen ----------
-- Vergibt die Nummer, prüft die Angaben nach § 14 UStG und schreibt fest –
-- in einer Transaktion. Ein Abbruch hinterlässt keine Lücke: die Nummer wird
-- erst mit dem erfolgreichen Update verbraucht.
create or replace function public.rechnung_stellen(p_rechnung uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.rechnungen;
  b public.betriebe;
  k public.kunden;
  v_nr text;
  v_faellig date;
  versuche int := 0;
begin
  select * into r from public.rechnungen where id = p_rechnung;
  if not found then raise exception 'Rechnung nicht gefunden'; end if;
  if not public.darf_finanzen(r.betrieb_id) then raise exception 'Für Rechnungen fehlt die Berechtigung'; end if;
  if r.status <> 'entwurf' then raise exception 'Diese Rechnung ist bereits gestellt.'; end if;
  if r.storno_von is not null or r.korrektur_von is not null then
    raise exception 'Storno- und Korrekturrechnungen werden nicht über „Rechnung stellen“ erzeugt.';
  end if;

  select * into b from public.betriebe where id = r.betrieb_id;
  select * into k from public.kunden where id = r.kunde_id;

  -- Pflichtangaben, die das Programm prüfen kann
  if coalesce(trim(b.name), '') = '' then raise exception 'Dem Betrieb fehlt der Name.'; end if;
  if coalesce(trim(b.strasse), '') = '' or coalesce(trim(b.plz), '') = '' or coalesce(trim(b.ort), '') = '' then
    raise exception 'Dem Betrieb fehlt die vollständige Anschrift.';
  end if;
  if coalesce(b.kleinunternehmer, false) = false
     and coalesce(r.steuerfall, 'normal') <> '13b'
     and coalesce(trim(b.ust_id), '') = '' and coalesce(trim(b.steuernummer), '') = '' then
    raise exception 'USt-IdNr. oder Steuernummer fehlt (Pflichtangabe auf der Rechnung).';
  end if;
  if k.id is null then raise exception 'Der Rechnung fehlt ein Kunde.'; end if;
  if k.betrieb_id <> r.betrieb_id then raise exception 'Der Kunde gehört nicht zu diesem Betrieb.'; end if;
  if coalesce(trim(k.name), '') = '' or coalesce(trim(k.strasse), '') = '' or coalesce(trim(k.ort), '') = '' then
    raise exception 'Dem Kunden fehlt die vollständige Anschrift.';
  end if;
  if coalesce(trim(r.leistungszeitraum), '') = '' then raise exception 'Der Leistungszeitraum fehlt.'; end if;
  if +r.brutto = 0 then raise exception 'Der Rechnungsbetrag ist 0.'; end if;
  if coalesce(jsonb_array_length(r.positionen), 0) = 0 then raise exception 'Die Rechnung hat keine Positionen.'; end if;

  -- Nummer holen und dabei bereits vergebene überspringen (z. B. aus Altdaten)
  loop
    v_nr := public.naechste_nr(r.betrieb_id, 'RE');
    exit when not exists (select 1 from public.rechnungen x where x.betrieb_id = r.betrieb_id and x.nr = v_nr);
    versuche := versuche + 1;
    if versuche > 10000 then raise exception 'Es konnte keine freie Rechnungsnummer gefunden werden.'; end if;
  end loop;

  v_faellig := coalesce(r.faellig, coalesce(r.datum, current_date) + coalesce(b.zahlungsziel_tage, 14));

  update public.rechnungen
     set nr = v_nr, status = 'gestellt', gestellt_at = now(), faellig = v_faellig
   where id = r.id and status = 'entwurf';
  if not found then raise exception 'Die Rechnung wurde zwischenzeitlich gestellt.'; end if;

  insert into public.verlauf(betrieb_id, bezug_typ, bezug_id, text)
  values (r.betrieb_id, 'rechnung', r.id,
          'Rechnung ' || v_nr || ' gestellt (' || to_char(r.brutto, 'FM999999990.00') || ' €)');

  return jsonb_build_object('id', r.id, 'nr', v_nr, 'faellig', v_faellig);
end $$;
revoke all on function public.rechnung_stellen(uuid) from public, anon;
grant execute on function public.rechnung_stellen(uuid) to authenticated;

-- ---------- 3. Stornorechnung ----------
create or replace function public.rechnung_stornieren(p_rechnung uuid, p_grund text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.rechnungen;
  g public.rechnungen;
  v_nr text;
  versuche int := 0;
begin
  select * into r from public.rechnungen where id = p_rechnung;
  if not found then raise exception 'Rechnung nicht gefunden'; end if;
  if not public.darf_finanzen(r.betrieb_id) then raise exception 'Für Rechnungen fehlt die Berechtigung'; end if;
  if r.status not in ('gestellt', 'teilbezahlt', 'bezahlt') then
    raise exception 'Nur gestellte Rechnungen lassen sich stornieren.';
  end if;
  if r.art = 'gutschrift' and r.storno_von is not null then
    raise exception 'Eine Stornorechnung lässt sich nicht stornieren.';
  end if;
  if exists (select 1 from public.rechnungen where storno_von = r.id) then
    raise exception 'Diese Rechnung ist bereits storniert.';
  end if;

  loop
    v_nr := public.naechste_nr(r.betrieb_id, 'RE');
    exit when not exists (select 1 from public.rechnungen x where x.betrieb_id = r.betrieb_id and x.nr = v_nr);
    versuche := versuche + 1;
    if versuche > 10000 then raise exception 'Es konnte keine freie Rechnungsnummer gefunden werden.'; end if;
  end loop;

  insert into public.rechnungen(
      betrieb_id, nr, art, kunde_id, auftrag_id, mwst, netto, brutto, datum, faellig, status,
      leistungszeitraum, steuerfall, storno_von, storno_grund, positionen, gestellt_at)
  values (
      r.betrieb_id, v_nr, 'gutschrift', r.kunde_id, r.auftrag_id, r.mwst, -(+r.netto), -(+r.brutto),
      current_date, current_date, 'gestellt', r.leistungszeitraum, coalesce(r.steuerfall, 'normal'),
      r.id, left(nullif(trim(coalesce(p_grund, '')), ''), 500),
      jsonb_build_array(jsonb_build_object(
        'id', gen_random_uuid(), 'typ', 'pos', 'text', 'Storno zu Rechnung ' || r.nr,
        'langtext', coalesce(nullif(trim(coalesce(p_grund, '')), ''), 'Stornierung'),
        'menge', 1, 'einheit', 'pausch.', 'preis', -(+r.netto))),
      now())
  returning * into g;

  update public.rechnungen set status = 'storniert' where id = r.id;

  insert into public.verlauf(betrieb_id, bezug_typ, bezug_id, text)
  values (r.betrieb_id, 'rechnung', r.id, 'Storniert durch Stornorechnung ' || v_nr);

  return jsonb_build_object('id', g.id, 'nr', v_nr, 'storno_von', r.nr);
end $$;
revoke all on function public.rechnung_stornieren(uuid, text) from public, anon;
grant execute on function public.rechnung_stornieren(uuid, text) to authenticated;

-- ---------- 4. Korrekturrechnung als Entwurf ----------
-- Legt eine bearbeitbare Kopie an, die auf die ursprüngliche Rechnung verweist.
-- Die Nummer vergibt erst rechnung_stellen.
create or replace function public.rechnung_korrektur_anlegen(p_rechnung uuid, p_grund text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.rechnungen;
  n public.rechnungen;
begin
  select * into r from public.rechnungen where id = p_rechnung;
  if not found then raise exception 'Rechnung nicht gefunden'; end if;
  if not public.darf_finanzen(r.betrieb_id) then raise exception 'Für Rechnungen fehlt die Berechtigung'; end if;
  if r.status = 'entwurf' then raise exception 'Ein Entwurf wird einfach geändert, dafür braucht es keine Korrekturrechnung.'; end if;

  insert into public.rechnungen(
      betrieb_id, nr, art, kunde_id, auftrag_id, mwst, netto, brutto, datum, faellig, status,
      leistungszeitraum, steuerfall, korrektur_von, storno_grund, positionen)
  values (
      r.betrieb_id, 'ENTWURF-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
      coalesce(r.art, 'rechnung'), r.kunde_id, r.auftrag_id, r.mwst, r.netto, r.brutto,
      current_date, null, 'entwurf', r.leistungszeitraum, coalesce(r.steuerfall, 'normal'),
      r.id, left(nullif(trim(coalesce(p_grund, '')), ''), 500), r.positionen)
  returning * into n;

  insert into public.verlauf(betrieb_id, bezug_typ, bezug_id, text)
  values (r.betrieb_id, 'rechnung', n.id, 'Korrekturentwurf zu Rechnung ' || r.nr);

  return jsonb_build_object('id', n.id, 'korrektur_von', r.nr);
end $$;
revoke all on function public.rechnung_korrektur_anlegen(uuid, text) from public, anon;
grant execute on function public.rechnung_korrektur_anlegen(uuid, text) to authenticated;
