import Link from "next/link";
import { cx } from "./cx";

type Item<T extends string> = { value: T; label: React.ReactNode; count?: number; href?: string };

/** 下線のタブ（画面案 .seg）。href があれば画面をまたぐリンク、なければ画面の中の切り替え */
export function UnderlineTabs<T extends string>({ items, value, onChange, label = "切り替え" }: { items: Item<T>[]; value: T; onChange?: (v: T) => void; label?: string }) {
  return (
    <nav aria-label={label} className="bleed gutter mb-[18px] flex gap-[22px] border-b border-hair">
      {items.map((it) => {
        const on = it.value === value;
        const cls = cx(
          "relative pb-[11px] pt-2.5 text-sm",
          on ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-sm after:bg-primary" : "text-ink-3",
        );
        const body = (
          <>
            {it.label}
            {!!it.count && <small className="ml-1 text-xs">{it.count}</small>}
          </>
        );
        return it.href ? (
          <Link key={it.value} href={it.href} className={cls} aria-current={on ? "page" : undefined}>
            {body}
          </Link>
        ) : (
          <button key={it.value} type="button" className={cls} aria-pressed={on} onClick={() => onChange?.(it.value)}>
            {body}
          </button>
        );
      })}
    </nav>
  );
}

/** 丸いチップ（画面案 .chips）。1つだけ選ぶ */
export function Chips<T extends string>({ items, value, onChange, className }: { items: { value: T; label: React.ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cx("flex flex-wrap gap-2", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          aria-pressed={it.value === value}
          onClick={() => onChange(it.value)}
          className={cx("inline-flex h-[30px] items-center rounded-full px-[13px] text-xs", it.value === value ? "bg-primary text-on-primary" : "bg-fill text-ink-2")}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** 小さな文字の切り替え（見出しの右の「日間・週間…」） */
export function TextTabs<T extends string>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <span className="flex gap-2.5">
      {items.map((it) => (
        <button key={it.value} type="button" onClick={() => onChange(it.value)} className={cx("text-xs", it.value === value ? "font-semibold text-ink" : "text-ink-3")}>
          {it.label}
        </button>
      ))}
    </span>
  );
}

/** 2〜3つから選ぶ（画面案 .seg2：薄いグレーの溝に、白い面が乗る） */
export function Segmented<T extends string>({ items, value, onChange, className }: { items: { value: T; label: React.ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cx("flex rounded-full bg-fill p-[3px]", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          aria-pressed={it.value === value}
          onClick={() => onChange(it.value)}
          className={cx("grid h-[38px] flex-1 place-items-center rounded-full text-[13px]", it.value === value ? "bg-surface font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,.08),0_0_0_.5px_rgba(0,0,0,.04)]" : "text-ink-2")}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
