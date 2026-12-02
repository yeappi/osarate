"use client";

import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { Icon, cx } from "@/ui";
import { BonusSheet } from "./BonusSheet";

/**
 * 画面の枠（画面案 .tabbar + .scroll）。どの画面もこれで包む
 * - タブの画面：<Screen title="シール">（大きい題、右に pt とログインボーナス）
 * - 奥の画面：<Screen title="バッグ" back="/stickers">（戻る、題、右に pt）
 * - 名刺のように自分で上を描く画面：<Screen bare>
 * balance="coin" で右の残高をコインにする（景品交換所）
 */
export function Screen({
  title,
  back,
  balance = "pt",
  bare,
  right,
  children,
}: {
  title?: string;
  back?: string;
  balance?: "pt" | "coin" | "none";
  bare?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (bare) return <div className="pb-[calc(64px+max(20px,env(safe-area-inset-bottom)))]">{children}</div>;
  return (
    <>
      <Header title={title ?? ""} back={back} balance={balance} right={right} />
      <main className="gutter pb-[calc(64px+max(20px,env(safe-area-inset-bottom))+28px)] pt-1.5">{children}</main>
    </>
  );
}

function Header({ title, back, balance, right }: { title: string; back?: string; balance: "pt" | "coin" | "none"; right?: React.ReactNode }) {
  const me = useMe();
  const w = me.data?.wallet;
  const [bonus, setBonus] = useState(false);
  return (
    <header className={cx("sticky top-0 z-20 flex h-14 items-center gap-1 bg-paper pr-2.5", back ? "pl-1" : "pl-5")}>
      {back && (
        <Link href={back} aria-label="戻る" className="grid h-11 w-11 place-items-center opacity-80">
          <Icon name="back" />
        </Link>
      )}
      <h1 className={cx("mr-auto truncate font-figure font-semibold tracking-[0.04em]", back ? "text-lg" : "text-[22px]")}>{title}</h1>
      {right}
      {w && balance !== "none" && (
        <span className="mr-1.5 text-[13px] tracking-[0.02em] text-ink/80 tabular-nums">
          <b className="mr-0.5 text-[15px] font-semibold">{formatNum(balance === "coin" ? w.balls : w.points)}</b>
          {balance === "coin" ? "コイン" : "pt"}
        </span>
      )}
      {w?.is_admin && !back && (
        <Link href="/admin" className="px-1.5 text-[11px] text-ink-3">
          運営
        </Link>
      )}
      {w && !back && balance !== "none" && <BonusButton available={w.login_bonus_available} onClick={() => setBonus(true)} />}
      {w && <BonusSheet open={bonus} onClose={() => setBonus(false)} wallet={w} />}
    </header>
  );
}

/** 贈り物のアイコン（受け取れるときは赤い点） */
export function BonusButton({ available, onClick }: { available: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={available ? "ログインボーナスを受け取る" : "ログインボーナス"} className="relative grid h-11 w-11 place-items-center opacity-80">
      <Icon name="gift" />
      {available && <span className="absolute right-2.5 top-[11px] h-[7px] w-[7px] rounded-full bg-accent shadow-[0_0_0_2px_var(--t-paper)]" />}
    </button>
  );
}
