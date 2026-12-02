"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { StickerView } from "@/components/StickerView";
import { follow as followAction } from "@/client/mutations";
import { formatNum } from "@/domain/format";
import type { CanvasItem, PublicProfile } from "@/domain/types";
import { avatarColor } from "@/features/shell/icons";

type Props = {
  profile: PublicProfile;
  isSelf: boolean;
  /** ログインしていない閲覧者 */
  guest?: boolean;
  follow: { following: number; followers: number; isFollowing: boolean };
  background: CanvasItem[];
  bgCanvas: { w: number; h: number };
};

/**
 * 名刺（画面案 P01 / P03）。スマホの1画面＝ボード。シールを貼った背景の上に、アイコン・名前・魅力値・応援力だけを置く。
 * それ以外（厳選の3枚・シール帳・図鑑）はスクロールした先（ProfileView）。
 * 将来のプロフィール着せ替えは、この section に data-theme を付けて切り替える。
 */
export function ProfileCard({ profile, isSelf, guest, follow, background, bgCanvas }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(390);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = w / bgCanvas.w;

  return (
    <section
      ref={ref}
      aria-label={`${profile.display_name}の名刺`}
      className="relative -mx-5 -mt-1 overflow-hidden bg-surface text-ink"
      style={{ height: "calc(100dvh - 56px - 64px - env(safe-area-inset-bottom))", minHeight: 560 }}
    >
      {/* 背景に貼ったシール */}
      {background.map((b) => (
        <div key={b.sticker_id} className="absolute [filter:var(--t-sticker-shadow)]" style={{ left: b.x * scale, top: b.y * scale }}>
          <StickerView name={b.name} imagePath={b.image_path} w={b.w} h={b.h} scale={scale} />
        </div>
      ))}

      <div className="absolute inset-x-0 top-[22%] z-[4] flex flex-col items-center text-center">
        <div
          className="figure flex h-[92px] w-[92px] items-center justify-center overflow-hidden rounded-full text-4xl text-white shadow-[0_0_0_3px_var(--t-surface),0_0_0_4px_var(--t-line),0_10px_24px_rgba(43,39,34,0.14)]"
          style={{ background: avatarColor(profile.display_name) }}
        >
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            profile.display_name.slice(0, 1)
          )}
        </div>
        <div className="figure mt-4 text-[30px] leading-tight">{profile.display_name}</div>
        <div className="mt-2 flex items-center gap-3 text-[13px] text-sub">
          <span>@{profile.handle}</span>
          <span className="h-[3px] w-[3px] rounded-full bg-current opacity-50" />
          <span>
            <b className="mr-0.5 text-[15px] font-bold text-ink">{formatNum(follow.followers)}</b>フォロワー
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          {isSelf ? (
            <Link href="/me/edit" className="inline-flex h-8 items-center rounded-full border border-line px-3.5 text-[13px] font-semibold">
              編集
            </Link>
          ) : guest ? (
            <Link href="/signup" className="inline-flex h-8 items-center rounded-full bg-ink px-3.5 text-[13px] font-semibold text-surface">
              はじめて、フォローする
            </Link>
          ) : (
            <>
              <ActionForm action={followAction} className="flex flex-col items-center">
                <input type="hidden" name="target" value={profile.user_id} />
                <input type="hidden" name="mode" value={follow.isFollowing ? "unfollow" : "follow"} />
                <button
                  type="submit"
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-semibold ${follow.isFollowing ? "border border-line text-sub" : "bg-ink text-surface"}`}
                >
                  {follow.isFollowing ? "フォロー中" : "フォロー"}
                </button>
              </ActionForm>
              <Link href={`/u/${profile.handle}/dex/main`} className="inline-flex h-8 items-center rounded-full border border-line px-3.5 text-[13px] font-semibold">
                ギフトを贈る
              </Link>
            </>
          )}
        </div>

        <div className="mt-6 grid w-[300px] grid-cols-2">
          {[
            ["魅力値", profile.charm_total],
            ["応援力", profile.support_total],
          ].map(([label, v], i) => (
            <div key={label} className={`flex flex-col items-center ${i ? "border-l border-line" : ""}`}>
              <span className="text-xs tracking-[0.08em] text-sub">{label}</span>
              <span className="figure text-[28px] leading-tight tabular-nums">{formatNum(Number(v))}</span>
            </div>
          ))}
        </div>
        {profile.bio && <p className="mt-5 max-w-[300px] whitespace-pre-wrap text-[13px] leading-relaxed text-sub">{profile.bio}</p>}
      </div>

      <a href="#rest" className="absolute inset-x-0 bottom-3.5 z-[4] flex flex-col items-center gap-0.5 text-[11px] text-ink-3">
        <span>シール帳と図鑑</span>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </a>
    </section>
  );
}
