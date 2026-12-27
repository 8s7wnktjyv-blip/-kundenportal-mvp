-- 025: Genannter Wettbewerberpreis am abgelehnten Angebot (Preis-Feedback).
-- Mehrfach ausführbar, ohne Datenverlust. Die Spalte ist leer (null), solange
-- der Kunde keinen Wettbewerberpreis genannt hat. Zugriffsregeln (RLS) bleiben
-- unverändert: Es gilt dieselbe Regel wie für alle Angebotsfelder.
-- Einspielen macht Dominik. Die App läuft auch ohne dieses Update weiter;
-- dann wird nur der Wettbewerberpreis nicht gespeichert (ehrlicher Hinweis).

alter table public.angebote add column if not exists wettbewerber_preis numeric(12,2);

alter table public.angebote drop constraint if exists angebote_wettbewerber_preis_pruefen;
alter table public.angebote add constraint angebote_wettbewerber_preis_pruefen
  check (wettbewerber_preis is null or wettbewerber_preis > 0);

comment on column public.angebote.wettbewerber_preis is
  'Vom Kunden genannter Wettbewerberpreis netto in Euro (optional, nur bei Ablehnung).';
