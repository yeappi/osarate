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
  [/^\/play/, "遊び場"],
  [/^\/stickers\/?$/, "シール"],
];
const SUB: [RegExp, string, string][] = [
  [/^\/bag/, "バッグ", "/stickers"],
  [/^\/stickers\/storage/, "保管", "/stickers"],
  [/^\/gifts/, "ギフト", "/stickers"],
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

  return (
    <>
      <header
        className={`sticky top-0 z-20 flex h-14 items-center gap-1 pr-2.5 ${sub ? "pl-1" : "pl-5"} ${isCard ? "bg-transparent" : "bg-bg/95 backdrop-blur"}`}
      >
        {sub && (
          <Link href={sub[2]} aria-label="戻る" className="flex h-11 w-11 items-center justify-center opacity-80">
            <NavIcon name="back" />
          </Link>
        )}
        <h1 className={`figure mr-auto truncate ${sub ? "text-lg" : "text-[22px]"}`}>{title}</h1>
        <span className="mr-1 text-[13px] text-sub">
          <b className="figure mr-0.5 text-[15px] text-ink">{formatNum(wallet.points)}</b>pt
        </span>
        {wallet.is_admin && !sub && (
          <Link href="/admin" className="px-2 text-[11px] text-ink-3">
            運営
          </Link>
        )}
        <button
          type="button"
          onClick={() => setBonus(true)}
          aria-label={wallet.login_bonus_available ? "ログインボーナスを受け取る" : "ログインボーナス"}
          className="relative flex h-11 w-11 items-center justify-center opacity-80"
        >
          <NavIcon name="gift" />
          {wallet.login_bonus_available && <span className="absolute right-2.5 top-[11px] h-[7px] w-[7px] rounded-full bg-accent shadow-[0_0_0_2px_var(--t-bg)]" />}
        </button>
      </header>
      <Sheet open={bonus} onClose={() => setBonus(false)} title="ログインボーナス">
        <div className="pb-2 text-center">
          <p className="text-[13px] text-sub">
            {wallet.login_streak > 0 ? `${wallet.login_streak}日つづけて来ています。` : ""}
            {wallet.login_bonus_available ? "今日の分を受け取れます。" : "今日の分は受け取りずみです。つぎは、あした0時から。"}
          </p>
          {wallet.login_bonus_available ? (
            <ActionForm action={claimLoginBonus} className="mt-5 flex flex-col items-stretch gap-2" onDone={(r) => r?.ok && setTimeout(() => setBonus(false), 900)}>
              <button type="submit" className="btn-big">
                受け取る
              </button>
            </ActionForm>
          ) : (
            <button type="button" className="btn-sub mt-5 w-full" onClick={() => setBonus(false)}>
              とじる
            </button>
          )}
          <p className="fnote mt-3">5日目からは毎日100pt。1日あけると1日目に戻ります。日付は日本時間0時で切り替わります。</p>
        </div>
      </Sheet>
    </>
  );
}
