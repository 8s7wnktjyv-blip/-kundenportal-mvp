-- =====================================================================
-- 023 – Anrede für Kunden. Bestehende Kunden erhalten „keine_angabe“.
-- Mehrfach ausführbar; bis zum Einspielen bleibt die App abwärtskompatibel.
-- =====================================================================

alter table public.kunden
  add column if not exists anrede text not null default 'keine_angabe';

alter table public.kunden drop constraint if exists kunden_anrede_check;
alter table public.kunden add constraint kunden_anrede_check
  check (anrede in ('herr', 'frau', 'familie', 'firma', 'keine_angabe'));

-- Kundenportal: Anrede und Ansprechpartner mitliefern, damit der Link dieselbe
-- Anrede zeigt wie Druck und PDF (U.angebotsEinleitung).
create or replace function public.portal_angebot(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'angebot', jsonb_build_object('nr', a.nr, 'titel', a.titel, 'einleitung', a.einleitung, 'positionen', a.positionen, 'mwst', a.mwst, 'netto', a.netto, 'brutto', a.brutto,
      'status', a.status, 'gueltig_bis', a.gueltig_bis, 'gesendet_at', a.gesendet_at, 'angenommen_at', a.angenommen_at, 'angenommen_name', a.angenommen_name, 'steuerfall', a.steuerfall),
    'kunde', jsonb_build_object('name', k.name, 'anrede', k.anrede, 'ansprechpartner', k.ansprechpartner),
    'betrieb', jsonb_build_object('name', b.name, 'telefon', b.telefon, 'email', b.email, 'strasse', b.strasse, 'plz', b.plz, 'ort', b.ort, 'logo', b.logo, 'kleinunternehmer', b.kleinunternehmer))
  from public.angebote a join public.betriebe b on b.id = a.betrieb_id left join public.kunden k on k.id = a.kunde_id
  where a.portal_token = p_token and coalesce(a.portal_aktiv, true) and a.status in ('gesendet','angenommen','abgelehnt') and length(p_token) >= 24;
$$;
