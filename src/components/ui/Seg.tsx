"use client";

// 画面の中の切り替え（下線のタブ）。件数は小さく右に添える
export function Seg<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <nav className="-mx-5 mb-4 flex gap-6 border-b border-line px-5" role="tablist">
      {items.map((i) => {
        const on = i.value === value;
        return (
          <button
            key={i.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(i.value)}
            className={`relative py-2.5 text-sm ${on ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded after:bg-primary" : "text-ink-3"}`}
          >
            {i.label}
            {i.count !== undefined && <small className="ml-1 font-num text-xs">{i.count}</small>}
          </button>
        );
      })}
    </nav>
  );
}

// 並べ替え・絞り込みのチップ
export function Chips<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <button
          key={i.value}
          type="button"
          aria-pressed={i.value === value}
          onClick={() => onChange(i.value)}
          className={`h-[30px] rounded-full px-3.5 text-xs ${i.value === value ? "bg-primary text-on-primary" : "bg-fill text-sub"}`}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}
