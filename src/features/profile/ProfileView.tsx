"use client";

import Link from "next/link";
import { bookTone } from "@/components/BookTile";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { DEXES } from "@/config/app";
import { fetchDex, useBooks, useFollowStats, useMe, useSetting, useShowcase } from "@/client/queries";
import { useQuery } from "@/client/store";
import { formatNum } from "@/domain/format";
import type { PublicProfile } from "@/domain/types";
import { ProfileActions } from "./ProfileActions";
import { ProfileCard } from "./ProfileCard";

/** プロフィール画面の本体（自分・他人で共通。画面案 P01/P02・P03/P05）。1画面目は名刺、下に厳選の3枚・シール帳・図鑑 */
export function ProfileView({ profile }: { profile: PublicProfile }) {
  const me = useMe();
  const viewerId = me.data?.userId ?? null;
  const isSelf = viewerId === profile.user_id;
  const follow = useFollowStats(profile.user_id, viewerId);
  const showcase = useShowcase(profile.user_id);
  const books = useBooks(profile.user_id);
  const canvas = useSetting<{ w: number; h: number }>("profile_bg_canvas");
  const dex = useQuery(`dexsummary:${profile.user_id}`, () =>
    Promise.all(
      DEXES.map(async (d) => {
        const entries = await fetchDex(profile.user_id, d.slug);
        return { ...d, owned: entries.filter((e) => e.owned).length, total: entries.length };
      }),
    ),
  );
  const favs = showcase.data?.favorites ?? [];

  return (
    <div>
      {showcase.data && follow.data ? (
        <ProfileCard
          profile={profile}
          isSelf={isSelf}
          guest={!viewerId}
          follow={follow.data}
          background={showcase.data.background}
          bgCanvas={canvas.data ?? { w: 360, h: 480 }}
        />
      ) : (
        <Loading error={showcase.error ?? follow.error} />
      )}

      <div id="rest" className="scroll-mt-14">
        {follow.data && (
          <div className="flex gap-6 pb-1 pt-6 text-[13px] text-sub">
            <span>
              <b className="mr-1 text-[15px] text-ink">{formatNum(follow.data.following)}</b>フォロー
            </span>
            <span>
              <b className="mr-1 text-[15px] text-ink">{formatNum(follow.data.followers)}</b>フォロワー
            </span>
          </div>
        )}

        <section className="mt-6">
          <div className="mb-3.5 flex items-baseline justify-between">
            <h2 className="figure text-lg">厳選の3枚</h2>
            {isSelf && (
              <Link href="/me/edit" className="text-xs text-ink-3">
                選びなおす
              </Link>
            )}
          </div>
          {favs.length === 0 ? (
            <p className="rounded-l bg-fill px-4 py-[18px] text-center text-[13px] leading-relaxed text-sub">
              {isSelf ? "いちばん見せたいシールを3枚まで選べます。" : "まだ選ばれていません。"}
              {isSelf && (
                <Link href="/me/edit" className="mt-2 block font-semibold text-ink underline underline-offset-4">
                  3枚を選ぶ
                </Link>
              )}
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {favs.slice(0, 3).map((f) => (
                <div key={f.sticker_id} className="grid aspect-square place-items-center rounded-m bg-tile p-3 [filter:var(--t-sticker-shadow)]">
                  <StickerView name={f.name} imagePath={f.image_path} w={f.width} h={f.height} fixed={80} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-7">
          <h2 className="figure mb-3.5 text-lg">シール帳</h2>
          {!books.data ? (
            <Loading error={books.error} />
          ) : books.data.length === 0 ? (
            <p className="rounded-l bg-fill px-4 py-[18px] text-center text-[13px] text-sub">まだありません</p>
          ) : (
            <ul className="grid grid-cols-3 gap-3">
              {books.data.map((b, i) => (
                <li key={b.id}>
                  <Link href={`/stickers/books/${b.id}`} className="flex flex-col gap-2">
                    <div className={`aspect-[3/4] rounded-[3px_6px_6px_3px] shadow-[inset_6px_0_0_rgba(0,0,0,0.07),0_6px_14px_rgba(43,39,34,0.12)] ${bookTone(b.type.theme, i)}`} />
                    <b className="truncate text-xs font-semibold">{b.type.name}</b>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-7">
          <h2 className="figure mb-2 text-lg">図鑑</h2>
          {!dex.data ? (
            <Loading error={dex.error} />
          ) : (
            <ul>
              {dex.data.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={isSelf ? `/dex/${d.slug}` : `/u/${profile.handle}/dex/${d.slug}`}
                    className="flex items-center gap-3 border-b border-line py-3.5 text-sm"
                  >
                    <span className="flex-1 font-semibold">{d.name}</span>
                    <span className="text-[13px] text-sub">
                      <b className="mr-0.5 text-ink">{d.owned}</b>/ {d.total}
                    </span>
                    <span className="h-1 w-16 overflow-hidden rounded-full bg-fill">
                      <i className="block h-full bg-ink" style={{ width: `${d.total ? (d.owned / d.total) * 100 : 0}%` }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-6">
          <ProfileActions profile={profile} />
        </div>
      </div>
    </div>
  );
}
