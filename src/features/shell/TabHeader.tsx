"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Sheet } from "@/components/ui";
import { claimLoginBonus } from "@/client/mutations";
import { formatNum } from "@/domain/format";
import type { Wallet } from "@/domain/types";
import { NavIcon } from "./icons";

// 画面の上の帯（画面案 .tabbar）。タブの画面は大きい題、奥の画面は「戻る」と題。右に pt とログインボーナス
const TABS: [RegExp, string][] = [
  [/^\/search/, "探す"],
  [/^\/shop/, "SHOP"],
  [/^\/play\/?$/, "遊び場"],
  [/^\/stickers\/?$/, "シール"],
];
const SUB: [RegExp, string, string][] = [
  [/^\/play\/prizes/, "景品交換所", "/play"],
  [/^\/bag/, "バッグ", "/stickers"],
  [/^\/stickers\/storage/, "保管", "/stickers"],
  [/^\/gifts/, "バッグ", "/stickers"],
  [/^\/dex\/main/, "メイン図鑑", "/stickers"],
  [/^\/dex\/elite/, "精鋭図鑑", "/stickers"],
  [/^\/dex\//, "図鑑", "/stickers"],
  [/^\/stickers\/books\//, "シール帳", "/stickers"],
  [/^\/me\/edit/, "名刺をととのえる", "/me"],
  [/^\/admin/, "運営", "/me"],
  [/^\/u\/[^/]+\/dex\//, "図鑑", "/search"],
  [/^\/u\/[^/]+\/?$/, "", "/search"],
];

export function TabHeader({ wallet }: { wallet: Wallet }) {
  const path = usePathname();
  const [bonus, setBonus] = useState(false);
  const tab = TABS.find(([r]) => r.test(path));
  const sub = SUB.find(([r]) => r.test(path));
  const isCard = /^\/(me|u\/[^/]+)\/?$/.test(path);
  const title = tab?.[1] ?? sub?.[1] ?? "";

  // 名刺の画面は、名刺の上に小さく重ねる（.hud）ので、ここでは出さない
  if (isCard) return null;

  return (
    <>
      <header className={sub ? "tabbar back-l" : "tabbar"}>
        {sub && (
          <Link href={sub[2]} className="icon-btn" aria-label="戻る">
            <NavIcon name="back" />
          </Link>
        )}
        <h1>{title}</h1>
        <span className="tools">
          {/* 景品交換所はコインで払うので、コインを出す（画面案 Y03） */}
          {/^\/play\/prizes/.test(path) ? (
            <span className="bal">
              <b>{formatNum(wallet.balls)}</b>コイン
            </span>
          ) : (
            <span className="bal">
              <b>{formatNum(wallet.points)}</b>pt
            </span>
          )}
          {wallet.is_admin && !sub && (
            <Link href="/admin" className="bal" style={{ fontSize: 11 }}>
              運営
            </Link>
          )}
          {!sub && (
            <button type="button" className="icon-btn" onClick={() => setBonus(true)} aria-label={wallet.login_bonus_available ? "ログインボーナスを受け取る" : "ログインボーナス"}>
              <NavIcon name="gift" />
              {wallet.login_bonus_available && <span className="pip" />}
            </button>
          )}
        </span>
      </header>
      <BonusSheet open={bonus} onClose={() => setBonus(false)} wallet={wallet} />
    </>
  );
}

/** ログインボーナス（画面案 N04）。名刺の .hud からも開く */
export function BonusSheet({ open, onClose, wallet }: { open: boolean; onClose: () => void; wallet: Wallet }) {
  return (
    <>
      <Sheet open={open} onClose={onClose} title="ログインボーナス">
        <div className="pb-2 text-center">
          <p className="text-[13px] text-sub">
            {wallet.login_streak > 0 ? `${wallet.login_streak}日つづけて来ています。` : ""}
            {wallet.login_bonus_available ? "今日の分を受け取れます。" : "今日の分は受け取りずみです。つぎは、あした0時から。"}
          </p>
          {wallet.login_bonus_available ? (
            <ActionForm action={claimLoginBonus} className="mt-5 flex flex-col items-stretch gap-2" onDone={(r) => r?.ok && setTimeout(onClose, 900)}>
              <button type="submit" className="btn-big">
                受け取る
              </button>
            </ActionForm>
          ) : (
            <button type="button" className="btn-sub mt-5 w-full" onClick={onClose}>
              とじる
            </button>
          )}
          <p className="fnote mt-3">5日目からは毎日100pt。1日あけると1日目に戻ります。日付は日本時間0時で切り替わります。</p>
        </div>
      </Sheet>
    </>
  );
}
