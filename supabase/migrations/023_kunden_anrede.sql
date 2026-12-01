-- =====================================================================
-- 023 – Anrede für Kunden. Bestehende Kunden erhalten „keine_angabe“.
-- Mehrfach ausführbar; bis zum Einspielen bleibt die App abwärtskompatibel.
-- =====================================================================

alter table public.kunden
  add column if not exists anrede text not null default 'keine_angabe';

alter table public.kunden drop constraint if exists kunden_anrede_check;
alter table public.kunden add constraint kunden_anrede_check
  check (anrede in ('herr', 'frau', 'familie', 'firma', 'keine_angabe'));
