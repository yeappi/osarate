"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { follow as followAction } from "@/client/mutations";
import { fetchDex, useBookCovers, useBooks, useFollowStats, useMe, useSetting, useShowcase, useStickers, useWeekGain } from "@/client/queries";
import { useQuery } from "@/client/store";
import { DEXES } from "@/config/app";
import { formatNum } from "@/domain/format";
import type { CanvasItem, PublicProfile, Sticker } from "@/domain/types";
import { BonusButton, Screen } from "@/shell/Screen";
import { BonusSheet } from "@/shell/BonusSheet";
import { Avatar, BookCover, Button, Icon, Loading, Meter, Percent, Rule, SectionHead, Spine, StickerArt, bookColor, cx, useAction, useToast } from "@/ui";
import { ProfileMenu } from "./ProfileMenu";

const OpenFlow = dynamic(() => import("../stickers/OpenFlow").then((m) => m.OpenFlow));
const EMPTY_BOARD_PLUS = "absolute left-[116px] top-1 grid h-16 w-16 rotate-6 place-items-center rounded-[10px] border-[1.5px] border-dashed border-ink-3 text-2xl text-ink-3";

/**
 * 名刺（画面案 P01・P02 自分／P03・P05 他人）。1画面目はボード（シールを貼った背景の上に、アイコン・名前・魅力値・応援力）。
 * スクロールした先に、フォロー数・厳選の3枚・お気に入りのシール帳・シール帳・図鑑
 */
export function ProfileScreen({ profile }: { profile: PublicProfile }) {
  const me = useMe();
  const viewer = me.data?.userId ?? null;
  const isSelf = viewer === profile.user_id;
  const follow = useFollowStats(profile.user_id, viewer);
  const showcase = useShowcase(profile.user_id);
  const canvas = useSetting<{ w: number; h: number }>("profile_bg_canvas");

  return (
    <Screen bare>
      <Board
        profile={profile}
        isSelf={isSelf}
        guest={!viewer}
        follow={follow.data}
        background={showcase.data?.background ?? []}
        canvas={canvas.data ?? { w: 360, h: 480 }}
      />
      <Rest profile={profile} isSelf={isSelf} following={follow.data?.following} followers={follow.data?.followers} />
    </Screen>
  );
}

function Board({
  profile,
  isSelf,
  guest,
  follow,
  background,
  canvas,
}: {
  profile: PublicProfile;
  isSelf: boolean;
  guest: boolean;
  follow?: { following: number; followers: number; isFollowing: boolean };
  background: CanvasItem[];
  canvas: { w: number; h: number };
}) {
  const me = useMe();
  const wallet = isSelf ? me.data?.wallet : null;
  const emptyBoard = isSelf && background.length === 0;
  const stickerOwner = emptyBoard ? profile.user_id : null;
  const sealed = useStickers(stickerOwner, "sealed");
  const opened = useStickers(stickerOwner, "opened");
  const firstPack = opened.data?.length === 0 ? sealed.data?.find((s) => s.type.category === "starter") : undefined;
  const firstActionPending = opened.loading || (opened.data?.length === 0 && sealed.loading);
  const [opening, setOpening] = useState<Sticker[] | null>(null);
  const firstActionLabel = firstPack ? "最初のシールを開ける" : "最初のシールを飾る";
  const openFirstPack = () => {
    if (firstPack) setOpening([firstPack]);
  };
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(390);
  const [bonus, setBonus] = useState(false);
  const [menu, setMenu] = useState(false);
  const doFollow = useAction(followAction);
  const gain = useWeekGain(profile.user_id);
  const toast = useToast();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = w / canvas.w;
  // 名刺をととのえたあとは、最後に飾ったシールを少しのあいだ目立たせる（?hl=）
  const [hl, setHl] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("hl");
    if (!id) return;
    setHl(id);
    const t = setTimeout(() => setHl(null), 2600);
    return () => clearTimeout(t);
  }, []);

  return (
    <section ref={ref} aria-label={`${profile.display_name}の名刺`} className="relative h-[calc(100dvh-64px-max(20px,env(safe-area-inset-bottom)))] min-h-[600px] overflow-hidden bg-surface">
      {background.map((b) => (
        <StickerArt
          thumb
          key={b.sticker_id}
          name={b.name}
          path={b.image_path}
          className={cx("absolute max-h-none max-w-none", hl === b.sticker_id && "rounded-lg outline-2 outline-offset-4 outline-ink outline-dashed")}
          style={{ left: b.x * scale, top: b.y * scale, width: b.w * scale }}
        />
      ))}

      <header className={cx("absolute inset-x-0 top-0 z-[5] flex h-14 items-center justify-between pr-2.5", isSelf ? "pl-[18px]" : "pl-1")}>
        {isSelf ? (
          <span />
        ) : (
          <Link href="/search" aria-label="探すに戻る" className="grid h-11 w-11 place-items-center opacity-80">
            <Icon name="back" />
          </Link>
        )}
        <span className="flex items-center">
          {wallet && (
            <>
              <span className="mr-1.5 text-[13px] text-ink/80 tabular-nums">
                <b className="mr-0.5 text-[15px] font-semibold">{formatNum(wallet.points)}</b>pt
              </span>
              <BonusButton available={wallet.login_bonus_available} onClick={() => setBonus(true)} />
              <BonusSheet open={bonus} onClose={() => setBonus(false)} wallet={wallet} />
            </>
          )}
          {!isSelf && !guest && (
            <button type="button" aria-label="その他（シェア・ブロック・通報）" onClick={() => setMenu(true)} className="grid h-11 w-11 place-items-center opacity-80">
              <Icon name="more" />
            </button>
          )}
        </span>
      </header>

      <div className="absolute inset-x-0 top-[30%] z-[4] flex flex-col items-center text-center">
        <div className="relative">
          <Avatar name={profile.display_name} url={profile.avatar_url} size={92} ring="card" />
          {/* はじめての日（画面案 H01）：まだ何も飾っていない */}
          {emptyBoard && (firstPack || firstActionPending ? (
            <button type="button" onClick={openFirstPack} disabled={firstActionPending} aria-label={firstActionLabel} className={EMPTY_BOARD_PLUS}>
              +
            </button>
          ) : (
            <Link href="/me/edit" aria-label="シールを飾る" className={EMPTY_BOARD_PLUS}>
              +
            </Link>
          ))}
        </div>
        <div className="mt-4 font-figure text-[30px] font-semibold leading-tight tracking-[0.02em]">{profile.display_name}</div>
        <div className="mt-2 flex items-center gap-3 text-[13px] text-ink-2">
          <span>@{profile.handle}</span>
          <span className="h-[3px] w-[3px] rounded-full bg-current opacity-50" />
          <span>
            <b className="mr-[3px] text-[15px] font-semibold text-ink tabular-nums">{formatNum(follow?.followers ?? 0)}</b>フォロワー
          </span>
        </div>
        <div className="mt-3 flex justify-center gap-2">
          {isSelf ? (
            <Button href="/me/profile" kind="secondary" size="sm">
              編集
            </Button>
          ) : guest ? (
            <Button href="/signup" size="sm">
              はじめて、フォローする
            </Button>
          ) : (
            <Button
              size="sm"
              kind={follow?.isFollowing ? "ghost" : "primary"}
              disabled={doFollow.pending || !follow}
              onClick={async () => {
                const r = await doFollow.run({ target: profile.user_id, mode: follow?.isFollowing ? "unfollow" : "follow" });
                if (r && !r.ok) toast(r.message ?? "できませんでした");
              }}
            >
              {follow?.isFollowing ? "フォロー中" : "フォローする"}
            </Button>
          )}
        </div>
        <div className="mt-[26px] grid w-[300px] grid-cols-2">
          {(
            [
              ["魅力値", profile.charm_total],
              ["応援力", profile.support_total],
            ] as const
          ).map(([label, v], i) => (
            <div key={label} className={cx("flex flex-col items-center", i > 0 && "border-l border-hair")}>
              <span className="text-xs tracking-[0.08em] text-ink-2">{label}</span>
              <span className="figure text-[28px] leading-[1.15]">{formatNum(v)}</span>
              {gain.data && <span className="mt-0.5 text-[11px] text-ink-3">今週 +{formatNum(i === 0 ? gain.data.charm : gain.data.support)}</span>}
            </div>
          ))}
        </div>
      </div>

      {emptyBoard && (
        <div className="absolute inset-x-0 top-[calc(30%+300px)] z-[4] flex justify-center">
          {firstPack || firstActionPending ? (
            <Button onClick={openFirstPack} disabled={firstActionPending} size="sm" className="h-10 px-5">
              {firstActionPending ? "読み込み中…" : firstActionLabel}
            </Button>
          ) : (
            <Button href="/me/edit" size="sm" className="h-10 px-5">{firstActionLabel}</Button>
          )}
        </div>
      )}
      {opening && <OpenFlow queue={opening} onClose={() => setOpening(null)} />}
      <a href="#rest" className="absolute inset-x-0 bottom-3.5 z-[4] flex flex-col items-center gap-0.5 text-[11px] text-ink-3">
        <span>シール帳と図鑑</span>
        <Icon name="down" size={18} />
      </a>
      {!isSelf && <ProfileMenu open={menu} onClose={() => setMenu(false)} profile={profile} />}
    </section>
  );
}

function Rest({ profile, isSelf, following, followers }: { profile: PublicProfile; isSelf: boolean; following?: number; followers?: number }) {
  const showcase = useShowcase(profile.user_id);
  const books = useBooks(profile.user_id);
  const dex = useQuery(`dexsummary:${profile.user_id}`, () =>
    Promise.all(
      DEXES.map(async (d) => {
        const entries = await fetchDex(profile.user_id, d.slug);
        return { ...d, owned: entries.filter((e) => e.owned).length, total: entries.length };
      }),
    ),
  );
  const favs = showcase.data?.favorites ?? [];
  const favBooks = showcase.data?.books ?? [];
  const sec = "gutter pt-7";

  return (
    <div id="rest" className="bg-surface pb-6">
      <div className="gutter flex gap-[22px] pb-6 pt-[22px] text-[13px] text-ink-2">
        <span>
          <b className="figure mr-1 text-[17px] text-ink">{formatNum(following ?? 0)}</b>フォロー
        </span>
        <span>
          <b className="figure mr-1 text-[17px] text-ink">{formatNum(followers ?? 0)}</b>フォロワー
        </span>
      </div>
      <Rule className="mx-5" />
      <section className={sec}>
        <SectionHead title="厳選の3枚" aside={isSelf && <Link href="/me/top3">選びなおす</Link>} />
        {favs.length === 0 ? (
          <p className="text-[13px] leading-[1.8] text-ink-2">{isSelf ? "いちばん見せたいシールを3枚まで選べます。" : "まだ選ばれていません。"}</p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {favs.slice(0, 3).map((f) => (
              <div key={f.sticker_id} className="flex aspect-square items-center justify-center overflow-hidden rounded-m bg-paper-2 p-3.5">
                <StickerArt thumb name={f.name} path={f.image_path} />
              </div>
            ))}
          </div>
        )}
      </section>
      {favBooks.length > 0 && (
        <section className={sec}>
          <SectionHead title="お気に入りのシール帳" aside={isSelf && <Link href="/me/top3">選びなおす</Link>} />
          <div className="grid grid-cols-3 gap-3">
            {favBooks.map((b, i) => (
              <Link key={b.id} href={`/stickers/books/${b.id}`} className="flex flex-col gap-2">
                <BookCover color={bookColor(null, i)} />
                <b className="truncate text-xs font-semibold">{b.name}</b>
              </Link>
            ))}
          </div>
        </section>
      )}
      <Rule className="mx-5 mt-7" />
      <section className={sec}>
        <SectionHead title="シール帳" aside={books.data && `${books.data.length}冊`} />
        {!books.data ? (
          <Loading error={books.error} />
        ) : books.data.length === 0 ? (
          <p className="text-[13px] text-ink-2">まだありません</p>
        ) : (
          <div className="grid grid-cols-4 gap-x-3 gap-y-4">
            {books.data.map((b, i) => (
              <Link key={b.id} href={`/stickers/books/${b.id}`} className="flex flex-col gap-2 text-center">
                <Spine color={bookColor(b.type.theme, i)} />
                <span className="line-clamp-2 min-h-[2.8em] text-xs leading-[1.4] text-ink-2">{b.type.name}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
      <Rule className="mx-5 mt-7" />
      <section className={sec}>
        <SectionHead title="図鑑" aside="一度でも持てば埋まる" />
        {!dex.data ? (
          <Loading error={dex.error} />
        ) : (
          dex.data.map((d) => {
            const pct = d.total ? Math.round((d.owned / d.total) * 100) : 0;
            return (
              <Link key={d.slug} href={isSelf ? `/dex/${d.slug}` : `/u/${profile.handle}/dex/${d.slug}`} className="flex items-center gap-3.5 border-t border-hair py-3.5 first:border-t-0">
                <div className="flex-1">
                  <b className="block text-sm font-semibold">{d.name}図鑑</b>
                  <span className="text-xs text-ink-3">
                    {d.owned} / {d.total} 種
                  </span>
                  <Meter pct={pct} className="mt-2" />
                </div>
                <Percent pct={pct} />
              </Link>
            );
          })
        )}
      </section>
      {isSelf && (
        <>
          <Rule className="mx-5 mt-7" />
          <section className="gutter pb-3 pt-4">
            <Link href="/me/edit" className="flex items-center gap-3.5 py-1.5">
              <div className="flex-1">
                <b className="block text-sm font-semibold">名刺のボードを変える</b>
                <span className="text-xs text-ink-3">シールを貼る・並べかえる</span>
              </div>
              <Icon name="chev" size={18} className="text-ink-3" />
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
