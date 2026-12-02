"use client";

import Link from "next/link";
import { stickerImageUrl } from "@/components/StickerView";

// シールタブ・バッグ・保管で使う小さな部品（画面案 N01 / N02 / N05）

// パックの色は種類から決める（画像がない未開封のシールの表紙）
const PACK = ["#8a7a63", "#56667d", "#a9847a", "#6f8a7a", "#7a6f8f", "#9a7f5f"];
export const packColor = (typeId: number) => PACK[typeId % PACK.length];

// シール帳の表紙の色（画面案 .book .cover）。theme 列で決め、ないときは並び順
const BOOK: Record<string, string> = { kraft: "#d9c7a8", midnight: "#20263a", rose: "#ead5d5" };
const BOOK_FALLBACK = ["#d9c7a8", "#20263a", "#ead5d5", "#c9d6cf", "#56667d"];
export const bookColor = (theme: string | undefined, i: number) => (theme && BOOK[theme]) || BOOK_FALLBACK[i % BOOK_FALLBACK.length];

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
    <Link href={href} className={active === key ? "on" : undefined} aria-current={active === key ? "page" : undefined}>
      {label}
      {!!n && <small>{n}</small>}
    </Link>
  );
  return (
    <nav className="seg" aria-label="バッグの種類">
      {tab("sealed", "/bag", "未開封", sealed)}
      {tab("gifts", "/gifts", "ギフト", gifts)}
      {tab("stock", "/stickers/storage", "保管", stock)}
    </nav>
  );
}

// 未開封のパック（画面案 .pack .p）。表紙の字は名前の1文字目
export function PackCover({ typeId, name, big = false }: { typeId: number; name: string; big?: boolean }) {
  return (
    <div className="p" style={{ background: packColor(typeId) }}>
      <span style={big ? { fontSize: 48 } : undefined}>{name.slice(0, 1)}</span>
    </div>
  );
}

// シールの絵（画面案の <img>）。画像がないものは名前の丸で代用
export function Art({ name, path, style }: { name: string; path: string | null | undefined; style?: React.CSSProperties }) {
  const url = stickerImageUrl(path ?? null);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={name} style={style} /> : <span className="art-fallback">{name}</span>;
}

// 画面案の .seg（下線のタブ）を、画面の中の切り替えに使う
export function SegTabs<T extends string>({ items, value, onChange, label }: { items: { value: T; label: React.ReactNode }[]; value: T; onChange: (v: T) => void; label?: string }) {
  return (
    <nav className="seg" aria-label={label ?? "切り替え"}>
      {items.map((it) => (
        <button key={it.value} type="button" className={value === it.value ? "on" : undefined} onClick={() => onChange(it.value)} aria-pressed={value === it.value}>
          {it.label}
        </button>
      ))}
    </nav>
  );
}
