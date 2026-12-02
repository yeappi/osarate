"use client";

import Link from "next/link";
import { Loading } from "@/components/Loading";
import { DEXES } from "@/config/app";
import { fetchDex, useBooks, useFollowStats, useMe, useSetting, useShowcase } from "@/client/queries";
import { useQuery } from "@/client/store";
import { formatNum } from "@/domain/format";
import type { PublicProfile } from "@/domain/types";
import { Art, bookColor } from "@/features/stickers/parts";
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
    <>
      {showcase.data && follow.data ? (
        <ProfileCard
          profile={profile}
          isSelf={isSelf}
          guest={!viewerId}
          wallet={isSelf ? me.data?.wallet : null}
          follow={follow.data}
          background={showcase.data.background}
          bgCanvas={canvas.data ?? { w: 360, h: 480 }}
        />
      ) : (
        <section className="board">
          <Loading error={showcase.error ?? follow.error} />
        </section>
      )}

      <div className="sheet" id="rest">
        {follow.data && (
          <div className="sec" style={{ paddingTop: 22 }}>
            <div className="counts">
              <span>
                <b>{formatNum(follow.data.following)}</b>フォロー
              </span>
              <span>
                <b>{formatNum(follow.data.followers)}</b>フォロワー
              </span>
            </div>
          </div>
        )}
        <div className="rule" />
        <section className="sec">
          <div className="sec-h">
            <h2>厳選の3枚</h2>
            {isSelf && <Link href="/me/edit?tab=top3">選びなおす</Link>}
          </div>
          {favs.length === 0 ? (
            <p className="lead-p">
              {isSelf ? "いちばん見せたいシールを3枚まで選べます。" : "まだ選ばれていません。"}
              {isSelf && (
                <>
                  {" "}
                  <Link href="/me/edit?tab=top3" style={{ fontWeight: 600, color: "var(--ink)", boxShadow: "inset 0 -1px 0 currentColor" }}>
                    3枚を選ぶ
                  </Link>
                </>
              )}
            </p>
          ) : (
            <div className="top3">
              {favs.slice(0, 3).map((f) => (
                <div key={f.sticker_id}>
                  <Art name={f.name} path={f.image_path} />
                </div>
              ))}
            </div>
          )}
        </section>
        <div className="rule" />
        <section className="sec">
          <div className="sec-h">
            <h2>シール帳</h2>
            {books.data && <span>{books.data.length}冊</span>}
          </div>
          {!books.data ? (
            <Loading error={books.error} />
          ) : books.data.length === 0 ? (
            <p className="lead-p">まだありません</p>
          ) : (
            <div className="shelf">
              {books.data.map((b, i) => (
                <Link key={b.id} href={`/stickers/books/${b.id}`}>
                  <span className="spine" style={{ background: bookColor(b.type.theme, i) }} />
                  <span className="n">{b.type.name}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
        <div className="rule" />
        <section className="sec">
          <div className="sec-h">
            <h2>図鑑</h2>
            <span>一度でも持てば埋まる</span>
          </div>
          {!dex.data ? (
            <Loading error={dex.error} />
          ) : (
            dex.data.map((d) => {
              const pct = d.total ? Math.round((d.owned / d.total) * 100) : 0;
              return (
                <Link key={d.slug} className="dex-row" href={isSelf ? `/dex/${d.slug}` : `/u/${profile.handle}/dex/${d.slug}`}>
                  <div className="t">
                    <b>{d.name}図鑑</b>
                    <span>
                      {d.owned} / {d.total} 種
                    </span>
                    <div className="meter">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <span className="pct">
                    {pct}
                    <small>%</small>
                  </span>
                </Link>
              );
            })
          )}
        </section>
        {isSelf && (
          <>
            <div className="rule" />
            <section className="sec" style={{ paddingBottom: 36 }}>
              <Link className="dex-row" href="/me/edit" style={{ border: 0, padding: "6px 0" }}>
                <div className="t">
                  <b>名刺のボードを変える</b>
                  <span>シールを貼る・並べかえる</span>
                </div>
                <svg className="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </section>
          </>
        )}
      </div>
    </>
  );
}
