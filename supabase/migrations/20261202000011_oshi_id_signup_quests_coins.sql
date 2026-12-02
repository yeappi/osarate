-- =====================================================================
-- 作り直し第3回の前半（2026-12-02）：クエスト合計1,000pt、はじめての1,000コイン、はじめての一枚、景品交換の1人上限
-- ID登録・ログインはアプリ側（Service Role で内部用メールのアカウントを作る）。DB はメール登録の判定だけを持つ
-- 「コイン」は表示の名前。列名（balls）・関数名（oshi_pachi_*）はそのまま
-- =====================================================================

-- 内部用メール（ID登録）ではない、確認ずみのメールを持っているか
create function public._oshi_has_real_email(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
     where u.id = p_uid and u.email_confirmed_at is not null
       and u.email is not null and u.email not like '%@users.oshirate.invalid'
  )
$$;
revoke all on function public._oshi_has_real_email(uuid) from public, anon, authenticated;

-- 本人がメールを登録ずみか（画面の出し分け用）
create function public.oshi_my_mail_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile();
begin
  return jsonb_build_object('has_email', public._oshi_has_real_email(v_uid));
end $$;
revoke all on function public.oshi_my_mail_status() from public, anon;
grant execute on function public.oshi_my_mail_status() to authenticated;

-- クエスト：メールなしで取れるのは合計300pt、残り700pt は「遊び場で景品と交換する」（メール登録が要る）
update public.oshi_quests set points = v.p
  from (values ('starter',30),('login_bonus',30),('bio',20),('open',40),('place',50),('top3',30),('buy',30),('follow',30),('give',40)) as v(c,p)
 where code = v.c;
insert into public.oshi_quests (code, title, points, sort)
  values ('exchange', '遊び場で景品と交換する（メールの登録が要ります）', 700, 10)
  on conflict (code) do nothing;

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
    when 'exchange'    then exists (select 1 from public.oshi_ball_ledger where user_id = p_uid and reason = 'exchange')
                         and public._oshi_has_real_email(p_uid)
    else false
  end;
end $$;

-- はじめての1,000コイン（遊び場をはじめて開いたとき。1人1回）
insert into public.oshi_settings (key, value, note)
  values ('pachi_first_coins', '1000', '遊び場をはじめて開いたときに渡すコイン（玉）')
  on conflict (key) do nothing;

create function public.oshi_pachi_first_coins(p_claim boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_amount bigint := coalesce(public._oshi_setting_int('pachi_first_coins'), 0);
        v_got boolean; v_balls bigint;
begin
  if p_claim then
    perform 1 from public.oshi_profiles where user_id = v_uid for update; -- 同時に押されても1回だけ
  end if;
  v_got := exists (select 1 from public.oshi_ball_ledger where user_id = v_uid and reason = 'first_coins');
  if p_claim and not v_got and v_amount > 0 then
    v_balls := public._oshi_change_balls(v_uid, v_amount, 'first_coins');
    return jsonb_build_object('available', false, 'granted', v_amount, 'balls', v_balls);
  end if;
  return jsonb_build_object('available', not v_got and v_amount > 0, 'granted', 0, 'amount', v_amount);
end $$;
revoke all on function public.oshi_pachi_first_coins(boolean) from public, anon;
grant execute on function public.oshi_pachi_first_coins(boolean) to authenticated;

-- 景品交換：1人あたりの上限を守る（はじめての一枚は1回だけ）
create or replace function public.oshi_pachi_exchange(p_request_id uuid, p_listing_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public._oshi_require_profile(); v_prev jsonb; v_l public.oshi_shop_listings; v_item uuid; v_bought int;
begin
  v_prev := public._oshi_idem_start(v_uid, p_request_id, 'pachi_exchange');
  if v_prev is not null then return v_prev; end if;
  select * into v_l from public.oshi_shop_listings where id = p_listing_id for update;
  if not found or v_l.venue <> 'prize' or not v_l.is_active
     or (v_l.starts_at is not null and now() < v_l.starts_at)
     or (v_l.ends_at   is not null and now() >= v_l.ends_at) then
    raise exception 'not_on_sale';
  end if;
  if v_l.stock is not null and v_l.sold_count >= v_l.stock then raise exception 'sold_out'; end if;
  select coalesce(qty,0) into v_bought from public.oshi_listing_purchases where listing_id = p_listing_id and user_id = v_uid;
  if v_l.per_user_limit is not null and coalesce(v_bought,0) >= v_l.per_user_limit then raise exception 'purchase_limit'; end if;
  perform public._oshi_change_balls(v_uid, -v_l.price, 'exchange', p_listing_id::text);
  update public.oshi_shop_listings set sold_count = sold_count + 1 where id = p_listing_id;
  insert into public.oshi_listing_purchases (listing_id, user_id, qty) values (p_listing_id, v_uid, 1)
    on conflict (listing_id, user_id) do update set qty = public.oshi_listing_purchases.qty + 1;
  if v_l.book_type_id is not null then
    v_item := public._oshi_grant_book(v_uid, v_l.book_type_id, 'prize');
  else
    v_item := public._oshi_grant_sticker(v_uid, v_l.sticker_type_id, 'sealed', 'prize');
  end if;
  return public._oshi_idem_finish(v_uid, p_request_id, jsonb_build_object(
    'item_id', v_item, 'item_kind', case when v_l.book_type_id is null then 'sticker' else 'book' end,
    'balls', (select balls from public.oshi_profiles where user_id = v_uid)));
end $$;
revoke all on function public.oshi_pachi_exchange(uuid, bigint) from public, anon;
grant execute on function public.oshi_pachi_exchange(uuid, bigint) to authenticated;

-- はじめての一枚（景品交換所の先頭。1,000コイン・1人1回）
insert into public.oshi_shop_listings (venue, sticker_type_id, price, per_user_limit, sort, is_active)
select 'prize', t.id, 1000, 1, 0, true
  from public.oshi_sticker_types t
 where t.image_path = '/stickers/pop_pop_lucky.png'
   and not exists (select 1 from public.oshi_shop_listings l where l.venue = 'prize' and l.sticker_type_id = t.id and l.per_user_limit = 1);
