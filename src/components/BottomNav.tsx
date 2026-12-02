"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon, avatarColor } from "@/features/shell/icons";

// 下のメニュー（画面案 .nav）。プロフは自分のアイコン、シールは未開封とギフトの数
export function BottomNav({ me, badge = 0 }: { me?: { name: string; avatarUrl: string | null }; badge?: number }) {
  const path = usePathname();
  const item = (href: string, label: string, active: boolean, icon: React.ReactNode) => (
    <li key={href}>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex h-[64px] flex-col items-center justify-center gap-[3px] text-[10px] tracking-wide ${active ? "font-semibold text-ink" : "text-ink-3"}`}
      >
        {icon}
        {label}
      </Link>
    </li>
  );
  const on = (p: string) => path.startsWith(p);
  const meActive = /^\/me(\/|$)/.test(path);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]" aria-label="メニュー">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {item("/search", "探す", on("/search"), <NavIcon name="search" />)}
        {item("/shop", "SHOP", on("/shop"), <NavIcon name="shop" />)}
        {item(
          "/me",
          "プロフ",
          meActive,
          <span
            className="figure flex h-7 w-7 items-center justify-center overflow-hidden rounded-full text-[13px] text-white"
            style={{
              background: me ? avatarColor(me.name) : "var(--t-fill)",
              boxShadow: `0 0 0 1.5px var(--t-surface), 0 0 0 ${meActive ? "3px var(--t-ink)" : "2.5px var(--t-line)"}`,
            }}
          >
            {me?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              me?.name.slice(0, 1)
            )}
          </span>,
        )}
        {item("/play", "遊び場", on("/play"), <NavIcon name="play" />)}
        {item(
          "/stickers",
          "シール",
          on("/stickers") || on("/bag") || on("/gifts") || on("/dex"),
          <span className="relative">
            <NavIcon name="sticker" />
            {badge > 0 && (
              <i className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-ink px-1 text-center font-num text-[10px] not-italic leading-4 text-surface">
                {badge > 99 ? "99+" : badge}
              </i>
            )}
          </span>,
        )}
      </ul>
    </nav>
  );
}
