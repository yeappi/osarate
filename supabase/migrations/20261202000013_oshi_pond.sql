-- =====================================================================
-- 釣り堀（作り直し案 FL10）。追加のみ。台・精算・上限は oshi_play_* を使う
-- 釣った記録（図鑑のもと）。request_id で冪等（再送で二重に数えない）
-- =====================================================================
create table public.oshi_pond_log (
  user_id    uuid not null references public.oshi_profiles(user_id) on delete cascade,
  request_id uuid not null,
  species    int  not null,
  size_cm    numeric(6,1) not null,
  caught_at  timestamptz not null default now(),
  primary key (user_id, request_id)
);
create index oshi_pond_log_species_idx on public.oshi_pond_log (user_id, species);
alter table public.oshi_pond_log enable row level security;
revoke all on public.oshi_pond_log from anon, authenticated;

insert into public.oshi_settings (key, value, note) values ('pond_bait_price', '250', '釣り堀の餌1かごのコイン')
on conflict (key) do nothing;

-- 記録（Service Role だけ）。はじめての種類なら true
create function public._oshi_pond_record(p_uid uuid, p_request_id uuid, p_species int, p_size numeric) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_first boolean;
begin
  v_first := not exists (select 1 from public.oshi_pond_log where user_id = p_uid and species = p_species and request_id <> p_request_id);
  insert into public.oshi_pond_log (user_id, request_id, species, size_cm) values (p_uid, p_request_id, p_species, p_size)
    on conflict do nothing;
  return v_first;
end $$;
revoke all on function public._oshi_pond_record(uuid, uuid, int, numeric) from public, anon, authenticated;
grant execute on function public._oshi_pond_record(uuid, uuid, int, numeric) to service_role;

-- 自分の図鑑（種類ごとの数といちばん大きい）
create function public.oshi_pond_dex() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('species', species, 'count', n, 'max', mx) order by species)
    from (select species, count(*) n, max(size_cm) mx from public.oshi_pond_log where user_id = v_uid group by species) t), '[]'::jsonb);
end $$;
revoke all on function public.oshi_pond_dex() from public, anon;
grant execute on function public.oshi_pond_dex() to authenticated;
