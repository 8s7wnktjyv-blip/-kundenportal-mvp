-- =====================================================================
-- 019 – Modul E Teil 3: EAN/GTIN für Lagerartikel
--
-- Die EAN verbindet den Kamera-Scan mit genau einem Lagerartikel je Betrieb.
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

alter table public.lager add column if not exists ean text;
do $$ begin
  alter table public.lager add constraint lager_ean_format
    check (ean is null or (ean ~ '^[0-9]+$' and length(ean) in (8, 12, 13, 14)));
exception when duplicate_object then null;
end $$;
create unique index if not exists lager_betrieb_ean_unique
  on public.lager(betrieb_id, ean) where ean is not null;
