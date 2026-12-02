"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { stickerImageUrl } from "@/components/StickerView";
import { Sheet } from "@/components/ui";
import { follow as followAction } from "@/client/mutations";
import { formatNum } from "@/domain/format";
import type { CanvasItem, PublicProfile, Wallet } from "@/domain/types";
import { NavIcon, avatarColor } from "@/features/shell/icons";
import { BonusSheet } from "@/features/shell/TabHeader";
import { ProfileActions } from "./ProfileActions";

type Props = {
  profile: PublicProfile;
  isSelf: boolean;
  /** ログインしていない閲覧者 */
  guest?: boolean;
  wallet?: Wallet | null;
  follow: { following: number; followers: number; isFollowing: boolean };
  background: CanvasItem[];
  bgCanvas: { w: number; h: number };
};

/**
 * 名刺（画面案 P01 / P03）。スマホの1画面＝ボード。マークアップとクラスは画面案のまま（見た目は oshi.css）。
 * ボードに貼ったシールの上に、アイコン・名前・魅力値・応援力だけを置く。続きはスクロールした先（ProfileView）。
 */
export function ProfileCard({ profile, isSelf, guest, wallet, follow, background, bgCanvas }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(390);
  const [bonus, setBonus] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = w / bgCanvas.w;

  return (
    <section ref={ref} className="board" aria-label={`${profile.display_name}の名刺`}>
      {background.map((b) => {
        const url = stickerImageUrl(b.image_path);
        return url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={b.sticker_id} className="st" src={url} alt={b.name} style={{ left: b.x * scale, top: b.y * scale, width: b.w * scale }} />
        ) : null;
      })}

      {isSelf ? (
        <header className="hud">
          <span />
          <span className="tools">
            {wallet && (
              <span className="bal">
                <b>{formatNum(wallet.points)}</b>pt
              </span>
            )}
            <button type="button" className="icon-btn" onClick={() => setBonus(true)} aria-label="ログインボーナス">
              <NavIcon name="gift" />
              {wallet?.login_bonus_available && <span className="pip" />}
            </button>
          </span>
        </header>
      ) : (
        <header className="hud" style={{ paddingLeft: 4 }}>
          <Link className="icon-btn" href="/search" aria-label="探すに戻る">
            <NavIcon name="back" />
          </Link>
          <span className="tools">
            {!guest && (
              <button type="button" className="icon-btn" onClick={() => setMenu(true)} aria-label="その他（シェア・ブロック・通報）">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <circle cx="6" cy="12" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                  <circle cx="18" cy="12" r="1.5" />
                </svg>
              </button>
            )}
          </span>
        </header>
      )}

      <div className="id">
        <div className="avatar" style={{ background: avatarColor(profile.display_name), overflow: "hidden" }}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            profile.display_name.slice(0, 1)
          )}
        </div>
        <div className="name">{profile.display_name}</div>
        <div className="handle-row">
          <span>@{profile.handle}</span>
          <span className="dot" />
          <span>
            <b>{formatNum(follow.followers)}</b>フォロワー
          </span>
        </div>
        <div className="acts">
          {isSelf ? (
            <Link className="pill line tap" href="/me/edit?tab=profile">
              編集
            </Link>
          ) : guest ? (
            <Link className="pill solid tap" href="/signup">
              はじめて、フォローする
            </Link>
          ) : (
            <ActionForm action={followAction} className="">
              <input type="hidden" name="target" value={profile.user_id} />
              <input type="hidden" name="mode" value={follow.isFollowing ? "unfollow" : "follow"} />
              <button type="submit" className={`pill tap ${follow.isFollowing ? "fl" : "solid"}`}>
                {follow.isFollowing ? "フォロー中" : "フォローする"}
              </button>
            </ActionForm>
          )}
        </div>
        <div className="figures">
          <div>
            <span className="lbl">魅力値</span>
            <span className="num">{formatNum(profile.charm_total)}</span>
          </div>
          <div>
            <span className="lbl">応援力</span>
            <span className="num">{formatNum(profile.support_total)}</span>
          </div>
        </div>
      </div>

      <a className="more" href="#rest">
        <span>シール帳と図鑑</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </a>

      {wallet && <BonusSheet open={bonus} onClose={() => setBonus(false)} wallet={wallet} />}
      <Sheet open={menu} onClose={() => setMenu(false)} title={`${profile.display_name}さん`}>
        <ProfileActions profile={profile} />
      </Sheet>
    </section>
  );
}
