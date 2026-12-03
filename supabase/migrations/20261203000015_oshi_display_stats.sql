-- 画面に出す数字を読む関数（読み取りだけ。SPEC §19-54）
-- ・人の一覧のフォロワー数 ・新しい名刺 ・名刺の「今週 +○」 ・シール帳の表紙（貼った枚数と、1ページ目のシール3枚）

-- 人の一覧（ランキング・検索・フォロー中）に添えるフォロワー数
create function public.oshi_follower_counts(p_ids uuid[]) returns table (user_id uuid, followers bigint)
language sql stable security definer set search_path = '' as $$
  select u.id, (select count(*) from public.oshi_follows f where f.followee_id = u.id)
    from unnest(p_ids[1:200]) as u(id);
$$;

-- 新しい名刺（探すの「新しい名刺」）。最近はじめた人から
create function public.oshi_new_profiles(p_limit int default 30)
returns table (user_id uuid, handle text, display_name text, avatar_url text, followers bigint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.handle, p.display_name, p.avatar_url,
         (select count(*) from public.oshi_follows f where f.followee_id = p.user_id), p.created_at
    from public.oshi_profiles p
   order by p.created_at desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

-- 名刺の「今週 +○」（魅力値・応援力の今週の増え方。ランキングの週間と同じ数え方）
create function public.oshi_week_gain(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'charm', coalesce((select sum(c.delta) from public.oshi_charm_ledger c
                        where c.user_id = p_user and c.created_at >= public._oshi_period_start('week')), 0),
    'support', coalesce((select sum(-l.delta) from public.oshi_point_ledger l
                          where l.user_id = p_user and l.is_support and l.created_at >= public._oshi_period_start('week')), 0));
$$;

-- シール帳の表紙：貼った枚数と、1ページ目に最初に貼った3枚（位置はページに対する割合）
create function public.oshi_book_covers(p_owner uuid)
returns table (book_id uuid, placed bigint, stickers jsonb)
language sql stable security definer set search_path = '' as $$
  select b.id,
         (select count(*) from public.oshi_placements pl where pl.book_id = b.id),
         coalesce((
           select jsonb_agg(jsonb_build_object('name', t.name, 'image', t.image_path,
                    'x', round(pl.x * 100.0 / bt.page_w, 1), 'y', round(pl.y * 100.0 / bt.page_h, 1),
                    'w', round(t.width * 100.0 / bt.page_w, 1)) order by pl.placed_at)
             from (select * from public.oshi_placements p2 where p2.book_id = b.id and p2.page = 1 order by p2.placed_at limit 3) pl
             join public.oshi_stickers s on s.id = pl.sticker_id
             join public.oshi_sticker_types t on t.id = s.type_id), '[]'::jsonb)
    from public.oshi_books b
    join public.oshi_book_types bt on bt.id = b.type_id
   where b.owner_id = p_owner;
$$;

do $$
declare f text;
begin
  foreach f in array array['oshi_follower_counts(uuid[])', 'oshi_new_profiles(int)', 'oshi_week_gain(uuid)', 'oshi_book_covers(uuid)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
