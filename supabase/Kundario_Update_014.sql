-- =====================================================================
-- 014 – Funktions-Flags für die Oberfläche
-- Eine einzige Quelle: Tabelle funktionen (Migration 013). Die App fragt beim
-- Anmelden ab, welche Funktionen freigeschaltet sind, statt die Liste selbst
-- zu führen. Die Datenbank bleibt maßgeblich; die Oberfläche blendet nur aus.
-- Kann mehrfach ausgeführt werden.
-- =====================================================================

create or replace function public.meine_funktionen()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(f.id order by f.id), '[]'::jsonb)
  from public.mitglieder m
  join public.funktionen f on public.hat_funktion(m.betrieb_id, f.id)
  where m.user_id = auth.uid() and m.aktiv;
$$;
revoke all on function public.meine_funktionen() from public, anon;
grant execute on function public.meine_funktionen() to authenticated;
