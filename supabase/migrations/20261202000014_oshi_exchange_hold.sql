-- 景品交換はメール登録ずみの人だけ（SPEC §3・画面案 Y03m／Y03w／A04）
-- メールがまだの人は「交換を取っておく」：コインをその場で引いて取り置き、メールの確認が済んだら交換を終える。
-- 取り置きは1人1つ。やめたら（または売り切れなどで交換できなかったら）コインを戻す。

create table public.oshi_exchange_holds (
  user_id    uuid primary key references public.oshi_profiles(user_id) on delete cascade,
  listing_id bigint not null references public.oshi_shop_listings(id),
  price      bigint not null,
  created_at timestamptz not null default now()
);
alter table public.oshi_exchange_holds enable row level security; -- 読み書きは関数だけ

-- 景品を渡す（交換・取り置きの仕上げで共通）。コインの増減はしない
create function public._oshi_prize_grant(p_uid uuid, p_l public.oshi_shop_listings) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_item uuid;
begin
  update public.oshi_shop_listings set sold_count = sold_count + 1 where id = p_l.id;
  insert into public.oshi_listing_purchases (listing_id, user_id, qty) values (p_l.id, p_uid, 1)
    on conflict (listing_id, user_id) do update set qty = public.oshi_listing_purchases.qty + 1;
  if p_l.book_type_id is not null then
    v_item := public._oshi_grant_book(p_uid, p_l.book_type_id, 'prize');
  else
    v_item := public._oshi_grant_sticker(p_uid, p_l.sticker_type_id, 'sealed', 'prize');
  end if;
  return jsonb_build_object('item_id', v_item, 'item_kind', case when p_l.book_type_id is null then 'sticker' else 'book' end);
end $$;
revoke all on function public._oshi_prize_grant(uuid, public.oshi_shop_listings) from public, anon, authenticated;

-- いま交換できるか（できなければエラーコード、できれば null）
create function public._oshi_prize_blocked(p_uid uuid, p_l public.oshi_shop_listings) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_bought int;
begin
  if p_l.id is null or p_l.venue <> 'prize' or not p_l.is_active
     or (p_l.starts_at is not null and now() < p_l.starts_at)
     or (p_l.ends_at   is not null and now() >= p_l.ends_at) then return 'not_on_sale'; end if;
  if p_l.stock is not null and p_l.sold_count >= p_l.stock then return 'sold_out'; end if;
  select coalesce(qty,0) into v_bought from public.oshi_listing_purchases where listing_id = p_l.id and user_id = p_uid;
  if p_l.per_user_limit is not null and coalesce(v_bought,0) >= p_l.per_user_limit then return 'purchase_limit'; end if;
  return null;
end $$;
revoke all on function public._oshi_prize_blocked(uuid, public.oshi_shop_listings) from public, anon, authenticated;

-- 交換（メール登録ずみの人）
create or replace function public.oshi_pachi_exchange(p_request_id uuid, p_listing_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_prev jsonb; v_l public.oshi_shop_listings; v_err text; v_res jsonb;
begin
  v_prev := public._oshi_idem_start(v_uid, p_request_id, 'pachi_exchange');
  if v_prev is not null then return v_prev; end if;
  if not public._oshi_has_real_email(v_uid) then raise exception 'email_required'; end if;
  select * into v_l from public.oshi_shop_listings where id = p_listing_id for update;
  v_err := public._oshi_prize_blocked(v_uid, v_l);
  if v_err is not null then raise exception '%', v_err; end if;
  perform public._oshi_change_balls(v_uid, -v_l.price, 'exchange', p_listing_id::text);
  v_res := public._oshi_prize_grant(v_uid, v_l);
  return public._oshi_idem_finish(v_uid, p_request_id, v_res || jsonb_build_object(
    'balls', (select balls from public.oshi_profiles where user_id = v_uid)));
end $$;

-- 交換を取っておく（メールがまだの人）
create function public.oshi_pachi_hold_exchange(p_request_id uuid, p_listing_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_prev jsonb; v_l public.oshi_shop_listings; v_err text;
begin
  v_prev := public._oshi_idem_start(v_uid, p_request_id, 'pachi_hold');
  if v_prev is not null then return v_prev; end if;
  if exists (select 1 from public.oshi_exchange_holds where user_id = v_uid) then raise exception 'hold_exists'; end if;
  select * into v_l from public.oshi_shop_listings where id = p_listing_id;
  v_err := public._oshi_prize_blocked(v_uid, v_l);
  if v_err is not null then raise exception '%', v_err; end if;
  perform public._oshi_change_balls(v_uid, -v_l.price, 'exchange_hold', p_listing_id::text);
  insert into public.oshi_exchange_holds (user_id, listing_id, price) values (v_uid, p_listing_id, v_l.price);
  return public._oshi_idem_finish(v_uid, p_request_id, jsonb_build_object(
    'held', true, 'balls', (select balls from public.oshi_profiles where user_id = v_uid)));
end $$;

-- 取り置きを終える。メールの確認が済んでいれば交換、交換できなければコインを戻す。何度呼んでも1回だけ効く
create function public.oshi_pachi_finish_hold() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_h public.oshi_exchange_holds; v_l public.oshi_shop_listings; v_err text; v_res jsonb;
begin
  select * into v_h from public.oshi_exchange_holds where user_id = v_uid for update;
  if not found then return jsonb_build_object('status', 'none'); end if;
  if not public._oshi_has_real_email(v_uid) then return jsonb_build_object('status', 'waiting'); end if;
  select * into v_l from public.oshi_shop_listings where id = v_h.listing_id for update;
  v_err := public._oshi_prize_blocked(v_uid, v_l);
  delete from public.oshi_exchange_holds where user_id = v_uid;
  if v_err is not null then
    perform public._oshi_change_balls(v_uid, v_h.price, 'exchange_refund', v_h.listing_id::text);
    return jsonb_build_object('status', 'refunded', 'reason', v_err, 'price', v_h.price);
  end if;
  v_res := public._oshi_prize_grant(v_uid, v_l);
  return v_res || jsonb_build_object('status', 'done');
end $$;

-- 取り置きをやめる（コインを戻す）
create function public.oshi_pachi_cancel_hold() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_h public.oshi_exchange_holds;
begin
  delete from public.oshi_exchange_holds where user_id = v_uid returning * into v_h;
  if v_h.user_id is null then return jsonb_build_object('status', 'none'); end if;
  perform public._oshi_change_balls(v_uid, v_h.price, 'exchange_refund', v_h.listing_id::text);
  return jsonb_build_object('status', 'canceled', 'price', v_h.price);
end $$;

do $$
declare f text;
begin
  foreach f in array array['oshi_pachi_hold_exchange(uuid, bigint)', 'oshi_pachi_finish_hold()', 'oshi_pachi_cancel_hold()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- メールの状態に、取り置き中の景品を足す
create or replace function public.oshi_my_mail_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_hold jsonb;
begin
  select jsonb_build_object('listing_id', h.listing_id, 'price', h.price,
           'name', coalesce(st.name, bt.name), 'created_at', h.created_at)
    into v_hold
    from public.oshi_exchange_holds h
    join public.oshi_shop_listings l on l.id = h.listing_id
    left join public.oshi_sticker_types st on st.id = l.sticker_type_id
    left join public.oshi_book_types bt on bt.id = l.book_type_id
   where h.user_id = v_uid;
  return jsonb_build_object(
    'has_email', public._oshi_has_real_email(v_uid),
    'pending_email', (select u.email_change from auth.users u where u.id = v_uid and coalesce(u.email_change, '') <> ''),
    'hold', v_hold);
end $$;

-- クエスト「遊び場で景品と交換する」：景品を受け取っていて、メール登録ずみ
create or replace function public._oshi_quest_done(p_uid uuid, p_code text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  return case p_code
    when 'starter'     then exists (select 1 from public.oshi_starter_choices where user_id = p_uid)
    when 'login_bonus' then exists (select 1 from public.oshi_point_ledger where user_id = p_uid and reason = 'login_bonus')
    when 'bio'         then exists (select 1 from public.oshi_profiles where user_id = p_uid and char_length(trim(bio)) > 0)
    when 'open'        then exists (select 1 from public.oshi_item_events where from_user = p_uid and item_kind = 'sticker' and event = 'open')
    when 'place'       then exists (select 1 from public.oshi_placements p join public.oshi_stickers s on s.id = p.sticker_id where s.owner_id = p_uid)
    when 'top3'        then exists (select 1 from public.oshi_profile_favorites where user_id = p_uid)
    when 'buy'         then exists (select 1 from public.oshi_point_ledger where user_id = p_uid and reason in ('buy_sticker','buy_listing'))
    when 'follow'      then exists (select 1 from public.oshi_follows where follower_id = p_uid)
    when 'give'        then exists (select 1 from public.oshi_transfers where from_user = p_uid)
                         or exists (select 1 from public.oshi_item_events where from_user = p_uid and item_kind = 'book' and event = 'present')
    when 'exchange'    then exists (select 1 from public.oshi_listing_purchases pu join public.oshi_shop_listings l on l.id = pu.listing_id
                                     where pu.user_id = p_uid and l.venue = 'prize')
                         and public._oshi_has_real_email(p_uid)
    else false
  end;
end $$;
