"use client";

import Link from "next/link";

// シールタブ・バッグ・保管で使う小さな部品（画面案 N01 / N02 / N05）

// パックの色は種類から決める（画像がない未開封のシールの表紙）
const PACK = ["#8a7a63", "#56667d", "#a9847a", "#6f8a7a", "#7a6f8f", "#9a7f5f"];
export const packColor = (typeId: number) => PACK[typeId % PACK.length];

export function SectionHead({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div className="mb-3.5 flex items-baseline justify-between">
      <h2 className="figure text-lg">{title}</h2>
      {right && <span className="flex gap-3 text-xs text-ink-3">{right}</span>}
    </div>
  );
}

// バッグ・ギフト・保管の切り替え（画面案 .seg を、画面をまたぐリンクで）
export function BagTabs({ active, sealed, gifts, stock }: { active: "sealed" | "gifts" | "stock"; sealed?: number; gifts?: number; stock?: number }) {
  const tab = (key: typeof active, href: string, label: string, n?: number) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`relative py-2.5 text-sm ${active === key ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded after:bg-primary" : "text-ink-3"}`}
    >
      {label}
      {n !== undefined && <small className="ml-1 font-num text-xs">{n}</small>}
    </Link>
  );
  return (
    <nav className="-mx-5 mb-4 flex gap-6 border-b border-line px-5" aria-label="バッグの種類">
      {tab("sealed", "/bag", "未開封", sealed)}
      {tab("gifts", "/gifts", "ギフト", gifts)}
      {tab("stock", "/stickers/storage", "保管", stock)}
    </nav>
  );
}

// 未開封のパック（表紙）
export function PackCover({ typeId, name, big = false }: { typeId: number; name: string; big?: boolean }) {
  return (
    <div
      className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-s shadow-[0_6px_14px_rgba(43,39,34,0.12)] before:absolute before:inset-x-0 before:top-0 before:h-3 before:bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.08)_0_3px,transparent_3px_6px)]"
      style={{ background: packColor(typeId) }}
    >
      <span className={`figure text-white/90 ${big ? "text-5xl" : "text-[22px]"}`}>{name.slice(0, 1)}</span>
    </div>
  );
}
