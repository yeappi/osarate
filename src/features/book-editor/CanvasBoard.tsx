"use client";

import { useRef } from "react";
import { StickerView } from "@/components/StickerView";
import { toLogical, type Size } from "@/domain/canvas";
import type { CanvasItem } from "@/domain/types";

type Props = {
  canvas: Size;
  items: CanvasItem[];
  displayWidth?: number;
  selectedId?: string | null;
  /** 何もない所をタップ（論理座標） */
  onCanvasTap?: (x: number, y: number) => void;
  onItemTap?: (stickerId: string) => void;
  className?: string;
  /** ページの地の色（シール帳の種類ごと）。なければ紙の白 */
  pageColor?: string;
};

/** シール帳のページ・プロフィール背景で共通のキャンバス表示。後に貼ったものが上 */
export function CanvasBoard({ canvas, items, displayWidth = 320, selectedId, onCanvasTap, onItemTap, className, pageColor }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const scale = displayWidth / canvas.w;
  const rendered = { w: displayWidth, h: canvas.h * scale };

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden rounded-[3px_8px_8px_3px] shadow-[inset_8px_0_0_rgba(0,0,0,0.06),0_14px_34px_rgba(43,39,34,0.14)] ${className ?? ""}`}
      style={{ width: rendered.w, height: rendered.h, background: pageColor ?? "#fbf8f1" }}
      onClick={(e) => {
        if (!onCanvasTap || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const p = toLogical(e.clientX - r.left, e.clientY - r.top, rendered, canvas);
        onCanvasTap(p.x, p.y);
      }}
    >
      {items.map((it) => {
        // 小さいシールでも指で触れるように、見えない触れる範囲を最低44pxまで広げる
        const pad = Math.max(0, (44 - Math.min(it.w, it.h) * scale) / 2);
        return (
        <button
          type="button"
          key={it.sticker_id}
          className={`absolute rounded-xl [filter:var(--t-sticker-shadow)] ${selectedId === it.sticker_id ? "outline-2 outline-offset-4 outline-dashed outline-ink" : ""}`}
          style={{ left: it.x * scale, top: it.y * scale }}
          onClick={(e) => {
            if (!onItemTap) return;
            e.stopPropagation();
            onItemTap(it.sticker_id);
          }}
        >
          {pad > 0 && <span aria-hidden className="absolute" style={{ inset: -pad }} />}
          <StickerView name={it.name} imagePath={it.image_path} w={it.w} h={it.h} scale={scale} />
        </button>
        );
      })}
    </div>
  );
}
