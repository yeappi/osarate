-- 運営：登録済みの種別・品目を直す、止めた品目も一覧に出す（画面案 M02〜M05）
-- 画像と図鑑・区分は作ったあと変えない（発行済みのシールの見た目と所属が変わるため）

create function public.oshi_admin_update_sticker_type(
  p_type_id bigint, p_name text, p_charm int, p_price_override int, p_rarity text,
  p_dex_visibility text, p_dex_purchasable boolean, p_max_supply int, p_sort int
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._oshi_require_admin();
  update public.oshi_sticker_types
     set name = p_name, charm = p_charm, price_override = p_price_override, rarity = p_rarity,
         dex_visibility = p_dex_visibility, dex_purchasable = p_dex_purchasable,
         max_supply = p_max_supply, sort = coalesce(p_sort, sort)
   where id = p_type_id;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.oshi_admin_update_book_type(
  p_type_id bigint, p_name text, p_charm int, p_price_override int
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._oshi_require_admin();
  update public.oshi_book_types set name = p_name, charm = p_charm, price_override = p_price_override where id = p_type_id;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.oshi_admin_update_listing(
  p_listing_id bigint, p_price int, p_stock int, p_per_user_limit int,
  p_starts_at timestamptz, p_ends_at timestamptz
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._oshi_require_admin();
  update public.oshi_shop_listings
     set price = p_price, stock = p_stock, per_user_limit = p_per_user_limit,
         starts_at = p_starts_at, ends_at = p_ends_at
   where id = p_listing_id;
  if not found then raise exception 'not_found'; end if;
end $$;

-- 止めたものも含めた品目の一覧（運営だけ）
create function public.oshi_admin_listings(p_venue text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._oshi_require_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', l.id, 'venue', l.venue, 'price', l.price, 'stock', l.stock, 'sold_count', l.sold_count,
      'per_user_limit', l.per_user_limit, 'starts_at', l.starts_at, 'ends_at', l.ends_at, 'is_active', l.is_active,
      'sticker_type', case when st.id is null then null else jsonb_build_object('id', st.id, 'name', st.name, 'image_path', st.image_path) end,
      'book_type', case when bt.id is null then null else jsonb_build_object('id', bt.id, 'name', bt.name) end
    ) order by l.is_active desc, l.sort, l.id desc)
      from public.oshi_shop_listings l
      left join public.oshi_sticker_types st on st.id = l.sticker_type_id
      left join public.oshi_book_types bt on bt.id = l.book_type_id
     where l.venue = p_venue), '[]'::jsonb);
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'oshi_admin_update_sticker_type(bigint, text, int, int, text, text, boolean, int, int)',
    'oshi_admin_update_book_type(bigint, text, int, int)',
    'oshi_admin_update_listing(bigint, int, int, int, timestamptz, timestamptz)',
    'oshi_admin_listings(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
