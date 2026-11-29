-- 012: Kündigung und Löschung beantragen (DSGVO Art. 17, AV-Vertrag: Löschung nach Vertragsende)
-- Die Geschäftsführung beantragt in den Einstellungen die Löschung (vorher Daten herunterladen).
-- Der Betreiber sieht den Antrag in seiner Betriebsliste; die endgültige Löschung macht er frühestens
-- 30 Tage später von Hand (Anleitung in EINRICHTEN.md), damit ein versehentlicher Klick keine Daten vernichtet.
-- Mehrfach ausführbar.

alter table public.betriebe add column if not exists loeschung_beantragt_am timestamptz;

create or replace function public.loeschung_beantragen(p_betrieb uuid, p_an boolean) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare t timestamptz;
begin
  if public.rolle_in(p_betrieb) is distinct from 'gf' then raise exception 'Nur die Geschäftsführung'; end if;
  t := case when p_an then now() else null end;
  update public.betriebe set loeschung_beantragt_am = t where id = p_betrieb;
  return t;
end $$;

-- Betriebsliste für den Betreiber jetzt mit Löschantrag
create or replace function public.betreiber_betriebe() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.ist_betreiber() then raise exception 'Nur für den Betreiber'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'gewerk', b.gewerk, 'ort', b.ort, 'created_at', b.created_at,
    'partner_code', b.partner_code, 'loeschung_beantragt_am', b.loeschung_beantragt_am) order by b.created_at desc), '[]'::jsonb) from public.betriebe b);
end $$;

revoke all on function public.loeschung_beantragen(uuid, boolean) from public, anon;
grant execute on function public.loeschung_beantragen(uuid, boolean) to authenticated;
