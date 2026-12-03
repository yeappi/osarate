"use client";

import { useRef } from "react";
import { toLogical, type Size } from "@/domain/canvas";
import type { CanvasItem } from "@/domain/types";
import { StickerArt, cx } from "@/ui";

/** シール帳のページ・名刺のボードで共通の台紙。後に貼ったものが上。width は表示の幅（px） */
export function Canvas({
  canvas,
  items,
  width,
  color,
  dotted,
  selectedId,
  onTap,
  onItemTap,
  className,
}: {
  canvas: Size;
  items: CanvasItem[];
  width: number;
  color?: string;
  dotted?: boolean;
  selectedId?: string | null;
  onTap?: (x: number, y: number) => void;
  onItemTap?: (id: string) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scale = width / canvas.w;
  const size = { w: width, h: canvas.h * scale };
  return (
    <div
      ref={ref}
      className={cx("relative overflow-hidden", className)}
      style={{
        width: size.w,
        height: size.h,
        background: color ?? "#fbf8f1",
        backgroundImage: dotted ? "radial-gradient(rgba(0,0,0,.09) 1px, transparent 1.2px)" : undefined,
        backgroundSize: dotted ? "14px 14px" : undefined,
      }}
      onClick={(e) => {
        if (!onTap || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const p = toLogical(e.clientX - r.left, e.clientY - r.top, size, canvas);
        onTap(p.x, p.y);
      }}
    >
      {items.map((it) => {
        // 小さいシールでも指で触れるよう、見えない触れる範囲を最低44pxまで広げる
        const pad = Math.max(0, (44 - Math.min(it.w, it.h) * scale) / 2);
        return (
          <button
            type="button"
            key={it.sticker_id}
            className={cx("absolute", selectedId === it.sticker_id && "rounded-xl outline-2 outline-offset-4 outline-ink outline-dashed")}
            style={{ left: it.x * scale, top: it.y * scale }}
            onClick={(e) => {
              if (!onItemTap) return;
              e.stopPropagation();
              onItemTap(it.sticker_id);
            }}
          >
            {pad > 0 && <span aria-hidden className="absolute" style={{ inset: -pad }} />}
            <StickerArt thumb name={it.name} path={it.image_path} className="max-h-none max-w-none object-contain" style={{ width: it.w * scale, height: it.h * scale }} />
          </button>
        );
      })}
    </div>
  );
}
