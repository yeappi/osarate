"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon, avatarColor } from "@/features/shell/icons";

// 下のメニュー（画面案 .nav：探す｜SHOP｜プロフ｜遊び場｜シール）。見た目は oshi.css
export function BottomNav({ me, badge = 0 }: { me?: { name: string; avatarUrl: string | null }; badge?: number }) {
  const path = usePathname();
  const on = (...p: string[]) => p.some((x) => path.startsWith(x));
  const meOn = /^\/me(\/|$)/.test(path);
  const a = (href: string, active: boolean, children: React.ReactNode) => (
    <Link href={href} className={active ? "on" : undefined} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
  return (
    <nav className="nav" aria-label="メニュー">
      {a("/search", on("/search"), <><NavIcon name="search" />探す</>)}
      {a("/shop", on("/shop"), <><NavIcon name="shop" />SHOP</>)}
      {a(
        "/me",
        meOn,
        <>
          <span className="me" style={{ background: me ? avatarColor(me.name) : "var(--fill)", overflow: "hidden" }}>
            {me?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              me?.name.slice(0, 1)
            )}
          </span>
          プロフ
        </>,
      )}
      {a("/play", on("/play"), <><NavIcon name="play" />遊び場</>)}
      {a(
        "/stickers",
        /^\/stickers\/?$/.test(path),
        <>
          <span className="ico">
            <NavIcon name="sticker" />
            {badge > 0 && <i className="nb">{badge > 99 ? "99+" : badge}</i>}
          </span>
          シール
        </>,
      )}
    </nav>
  );
}
