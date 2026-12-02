-- =====================================================================
-- 遊び場の土台（SPEC §12.2 第1段階：猫競馬・スクラッチ）。追加のみ
-- 抽選はサーバー（Route Handler・TypeScript のエンジン）、精算と状態は DB の1回の処理
-- _oshi_play_* は Service Role だけが呼べる（払い出しを偽造できないように）
-- =====================================================================

create table public.oshi_play_units (
  user_id uuid not null references public.oshi_profiles(user_id) on delete cascade,
  game    text not null check (game in ('cats','scratch','pond','pachinko','slot')),
  slot_no smallint not null check (slot_no between 1 and 3),
  day     date not null,
  setting smallint not null check (setting between 1 and 6),
  state   jsonb not null,
  version int not null default 0,
  primary key (user_id, game, slot_no)
);
create table public.oshi_play_daily (
  user_id uuid not null references public.oshi_profiles(user_id) on delete cascade,
  game    text not null,
  day     date not null,
  used    int  not null default 0,
  primary key (user_id, game, day)
);
alter table public.oshi_play_units enable row level security;
alter table public.oshi_play_daily enable row level security;
revoke all on public.oshi_play_units, public.oshi_play_daily from anon, authenticated;

insert into public.oshi_settings (key, value, note) values
  ('play_setting_weights', '[4,2,2,2,1,1]', '設定1〜6の配分（合計12）'),
  ('play_rtp', '[0.967,0.975,0.988,1.028,1.057,1.092]', '設定1〜6の機械割'),
  ('play_caps', '{"cats":100,"scratch":400,"pond":8000,"pachinko":8000,"slot":8000}', '1日の上限（回）'),
  ('play_scratch_price', '250', 'スクラッチ1枚のコイン'),
  ('play_cats_bets', '[250,500,1000]', '猫競馬の賭け額')
on conflict (key) do nothing;

-- 自分の3つ（画面に出す分だけ。設定と secret は返さない）
create function public.oshi_play_units(p_game text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_today date := public._oshi_today();
begin
  return jsonb_build_object(
    'today', v_today,
    'used', coalesce((select used from public.oshi_play_daily where user_id = v_uid and game = p_game and day = v_today), 0),
    'cap', (public._oshi_setting('play_caps') ->> p_game)::int,
    'units', coalesce((
      select jsonb_agg(jsonb_build_object('slot', u.slot_no, 'fresh', u.day = v_today, 'version', u.version, 'public', u.state -> 'public') order by u.slot_no)
        from public.oshi_play_units u where u.user_id = v_uid and u.game = p_game), '[]'::jsonb));
end $$;
revoke all on function public.oshi_play_units(text) from public, anon;
grant execute on function public.oshi_play_units(text) to authenticated;

-- 3つを書き込む（日付替わり・更新）。進行中（public.busy = true）は上書きしない。冪等
create function public._oshi_play_put_units(p_uid uuid, p_request_id uuid, p_game text, p_units jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_prev jsonb; v_u jsonb; v_today date := public._oshi_today();
begin
  v_prev := public._oshi_idem_start(p_uid, p_request_id, 'play_put_units');
  if v_prev is not null then return v_prev; end if;
  for v_u in select * from jsonb_array_elements(p_units) loop
    insert into public.oshi_play_units (user_id, game, slot_no, day, setting, state, version)
      values (p_uid, p_game, (v_u ->> 'slot')::smallint, v_today, (v_u ->> 'setting')::smallint, v_u -> 'state', 0)
    on conflict (user_id, game, slot_no) do update
      set day = excluded.day, setting = excluded.setting, state = excluded.state, version = public.oshi_play_units.version + 1
      where coalesce((public.oshi_play_units.state -> 'public' ->> 'busy')::boolean, false) = false;
  end loop;
  return public._oshi_idem_finish(p_uid, p_request_id, jsonb_build_object('ok', true));
end $$;

-- 精算：冪等 → 版 → 日付 → 上限 → 賭け額と払い出し → 状態。返すのは保存した結果
create function public._oshi_play_settle(
  p_uid uuid, p_request_id uuid, p_game text, p_slot smallint, p_version int,
  p_stake bigint, p_payout bigint, p_used int, p_new_state jsonb, p_result jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_prev jsonb; v_u public.oshi_play_units; v_today date := public._oshi_today(); v_used int; v_cap int; v_balls bigint;
begin
  v_prev := public._oshi_idem_start(p_uid, p_request_id, 'play_settle');
  if v_prev is not null then return v_prev; end if;
  select * into v_u from public.oshi_play_units where user_id = p_uid and game = p_game and slot_no = p_slot for update;
  if not found then raise exception 'unit_expired'; end if;
  if v_u.version <> p_version then raise exception 'version_conflict'; end if;
  if v_u.day <> v_today then raise exception 'unit_expired'; end if;
  if p_stake < 0 or p_payout < 0 or p_used < 0 then raise exception 'invalid_bet'; end if;
  v_cap := (public._oshi_setting('play_caps') ->> p_game)::int;
  insert into public.oshi_play_daily (user_id, game, day, used) values (p_uid, p_game, v_today, p_used)
    on conflict (user_id, game, day) do update set used = public.oshi_play_daily.used + p_used
    returning used into v_used;
  if v_cap is not null and v_used > v_cap then raise exception 'daily_cap'; end if;
  v_balls := public._oshi_change_balls(p_uid, -p_stake, 'play_stake', p_game);
  if p_payout > 0 then v_balls := public._oshi_change_balls(p_uid, p_payout, 'play_payout', p_game); end if;
  update public.oshi_play_units set state = coalesce(p_new_state, state), version = version + 1
   where user_id = p_uid and game = p_game and slot_no = p_slot;
  return public._oshi_idem_finish(p_uid, p_request_id,
    coalesce(p_result, '{}'::jsonb) || jsonb_build_object('balls', v_balls, 'used', v_used, 'cap', v_cap, 'stake', p_stake, 'payout', p_payout));
end $$;

revoke all on function public._oshi_play_put_units(uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public._oshi_play_settle(uuid, uuid, text, smallint, int, bigint, bigint, int, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public._oshi_play_put_units(uuid, uuid, text, jsonb) to service_role;
grant execute on function public._oshi_play_settle(uuid, uuid, text, smallint, int, bigint, bigint, int, jsonb, jsonb) to service_role;
