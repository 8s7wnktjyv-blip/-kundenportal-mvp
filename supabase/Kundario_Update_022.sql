-- =====================================================================
-- 022 – Unveränderlicher Baustellen-Chat je Auftrag
-- Nur aktive Mitglieder des Betriebs dürfen lesen und schreiben. Mehrfach ausführbar.
-- =====================================================================

create table if not exists public.baustellen_chat (
  id uuid primary key default gen_random_uuid(),
  betrieb_id uuid not null references public.betriebe(id) on delete cascade,
  auftrag_id uuid not null,
  user_id uuid not null default auth.uid(),
  text text not null check (length(trim(text)) between 1 and 4000),
  created_at timestamptz not null default now(),
  foreign key (auftrag_id, betrieb_id)
    references public.auftraege(id, betrieb_id) on delete restrict
);
create index if not exists baustellen_chat_auftrag_zeit
  on public.baustellen_chat(betrieb_id, auftrag_id, created_at desc);

alter table public.baustellen_chat enable row level security;
drop policy if exists baustellen_chat_lesen on public.baustellen_chat;
drop policy if exists baustellen_chat_neu on public.baustellen_chat;
create policy baustellen_chat_lesen on public.baustellen_chat for select to authenticated
  using (public.ist_mitglied(betrieb_id));
create policy baustellen_chat_neu on public.baustellen_chat for insert to authenticated
  with check (public.ist_mitglied(betrieb_id) and user_id = auth.uid());

-- Autor und Zeit kommen stets aus der angemeldeten Sitzung bzw. der Datenbank.
create or replace function public.baustellen_chat_metadaten_setzen()
returns trigger language plpgsql set search_path = public as $$
begin
  new.user_id := auth.uid();
  new.created_at := now();
  return new;
end $$;
drop trigger if exists baustellen_chat_metadaten on public.baustellen_chat;
create trigger baustellen_chat_metadaten before insert on public.baustellen_chat
  for each row execute function public.baustellen_chat_metadaten_setzen();
revoke all on function public.baustellen_chat_metadaten_setzen() from public, anon, authenticated;

-- Keine Änderung oder Löschung über die App/API; Textnachrichten bleiben unverändert.
revoke all on public.baustellen_chat from public, anon, authenticated;
grant select, insert on public.baustellen_chat to authenticated;
