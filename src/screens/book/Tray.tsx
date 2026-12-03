"use client";

import { StickerArt, cx } from "@/ui";

export type TraySticker = { sticker_id: string; name: string; image_path: string | null; w: number; h: number };

/** 下の帯（画面案 B02・E01 の .tray）：貼れるシールを横に並べて、1つ選ぶ。同じシールは ×3 でまとめる */
export function Tray({ title, note, stickers, picked, onPick, empty }: { title: string; note?: string; stickers: TraySticker[]; picked: string | null; onPick: (id: string | null) => void; empty: React.ReactNode }) {
  const groups = new Map<string, { first: TraySticker; count: number }>();
  for (const s of stickers) {
    const k = `${s.name}|${s.image_path ?? ""}`;
    const g = groups.get(k);
    if (g) g.count++;
    else groups.set(k, { first: s, count: 1 });
  }
  return (
    <div className="fixed inset-x-0 bottom-0 z-[35] mx-auto max-w-[430px] rounded-t-[18px] bg-surface pb-[max(16px,env(safe-area-inset-bottom))] pt-3.5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
      <div className="gutter mb-2.5 flex items-baseline justify-between">
        <b className="text-sm font-semibold">{title}</b>
        {note && <span className="text-xs text-ink-3">{note}</span>}
      </div>
      {stickers.length === 0 ? (
        <div className="mx-5 rounded-m bg-fill px-3 py-4 text-center text-[13px] text-ink-2">{empty}</div>
      ) : (
        <div className="gutter flex gap-2.5 overflow-x-auto pb-1">
          {[...groups.values()].map(({ first: s, count }) => (
            <button
              key={s.sticker_id}
              type="button"
              aria-pressed={picked === s.sticker_id}
              onClick={() => onPick(picked === s.sticker_id ? null : s.sticker_id)}
              className={cx("relative flex h-16 w-16 flex-none items-center justify-center rounded-m bg-tile p-2", picked === s.sticker_id && "shadow-[inset_0_0_0_2px_var(--t-ink)]")}
            >
              <StickerArt thumb name={s.name} path={s.image_path} />
              {count > 1 && <span className="absolute bottom-0.5 right-1.5 text-[10px] text-ink-3">×{count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
