"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, Icon, cx } from "@/ui";

// 下のメニュー（画面案 .nav：探す｜SHOP｜プロフ｜遊び場｜シール）。タブの画面にいるときだけ光る
export function BottomNav({ me, badge = 0 }: { me: { name: string; avatarUrl: string | null }; badge?: number }) {
  const path = usePathname();
  const on = (re: RegExp) => re.test(path);
  const item = (href: string, active: boolean, icon: React.ReactNode, label: string) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx("flex flex-col items-center justify-center gap-[3px] text-[10px] tracking-[0.04em]", active ? "font-semibold text-primary" : "text-ink-3")}
    >
      {icon}
      {label}
    </Link>
  );
  const meOn = on(/^\/me\/?$/);
  return (
    <nav
      aria-label="メニュー"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto grid h-[calc(64px+max(20px,env(safe-area-inset-bottom)))] max-w-[430px] grid-cols-5 bg-surface pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-1px_0_var(--t-hair)]"
    >
      {item("/search", on(/^\/search/), <Icon name="search" />, "探す")}
      {item("/shop", on(/^\/shop/), <Icon name="shop" />, "SHOP")}
      {item("/me", meOn, <Avatar name={me.name} url={me.avatarUrl} size={28} ring={meOn ? "nav-on" : "nav"} />, "プロフ")}
      {item("/play", on(/^\/play\/?$/), <Icon name="play" />, "遊び場")}
      {item(
        "/stickers",
        on(/^\/stickers\/?$/),
        <span className="relative">
          <Icon name="sticker" />
          {badge > 0 && (
            <i className="absolute -right-2.5 -top-[5px] grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-bold not-italic text-on-primary shadow-[0_0_0_2px_var(--t-surface)]">
              {badge > 99 ? "99+" : badge}
            </i>
          )}
        </span>,
        "シール",
      )}
    </nav>
  );
}
