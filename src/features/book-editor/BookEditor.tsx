"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { StickerView } from "@/components/StickerView";
import { Notice } from "@/components/ui";
import { placeCentered } from "@/domain/canvas";
import type { CanvasItem } from "@/domain/types";
import { placeSticker, removeSticker } from "@/client/mutations";
import { CanvasBoard } from "./CanvasBoard";

type StorageSticker = { sticker_id: string; name: string; image_path: string | null; w: number; h: number };

type Props = {
  bookId: string;
  bookName: string;
  pageCount: number;
  canvas: { w: number; h: number };
  pageColor?: string;
  items: (CanvasItem & { page: number })[];
  storage: StorageSticker[];
  editable: boolean;
};

/**
 * シール帳（画面案 B01 見る・B02 はる）。
 * 見る：ページと、ページの点。持ち主には「シールをはる」。
 * はる：下の帯から保管のシールを選ぶ → ページを押すと、その場所に貼る（すぐ保存される）。貼ったシールを押す → 移動先を押す か「はがす」。
 * 回転・重ね順・拡縮は MVP 外。
 */
export function BookEditor({ bookId, bookName, pageCount, canvas, pageColor, items, storage, editable }: Props) {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth, 420)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pageItems = items.filter((i) => i.page === page);
  // 同じシールはまとめて「×3」で出す（選ぶと、その中の1枚を貼る）
  const groups = (() => {
    const m = new Map<string, { first: StorageSticker; count: number }>();
    for (const st of storage) {
      const k = `${st.name}|${st.image_path ?? ""}`;
      const g = m.get(k);
      if (g) g.count++;
      else m.set(k, { first: st, count: 1 });
    }
    return [...m.values()];
  })();
  const pickedSize = storage.find((s) => s.sticker_id === picked) ?? items.find((i) => i.sticker_id === picked) ?? null;
  const pickedIsPlaced = !!items.find((i) => i.sticker_id === picked);

  function run(fn: () => Promise<{ ok: boolean; message: string } | null>) {
    startTransition(async () => {
      const r = await fn();
      setMessage(r?.ok ? null : (r?.message ?? "うまくいきませんでした。もう一度押してください。"));
      if (r?.ok) setPicked(null);
    });
  }

  function onCanvasTap(x: number, y: number) {
    if (!editing || !picked || !pickedSize) return;
    const pos = placeCentered(x, y, { w: pickedSize.w, h: pickedSize.h }, canvas);
    if (!pos) {
      setMessage("このシールはページより大きいため貼れません");
      return;
    }
    run(() => placeSticker({ stickerId: picked, bookId, page, ...pos }));
  }

  const hint = !editing
    ? null
    : picked
      ? pickedIsPlaced
        ? "移動先を押すか、「はがす」"
        : "貼る場所を押してください（もう一度押すと選ぶのをやめる）"
      : "下からシールを選ぶか、貼ってあるシールを押す";

  return (
    <div className={editing ? "pb-[230px]" : ""}>
      {editing && (
        <div className="-mx-5 mb-3 flex h-12 items-center justify-between border-b border-line px-5">
          <span className="text-[13px] text-sub">
            {bookName}・{page} / {pageCount}
          </span>
          <button type="button" className="btn-pill bg-primary px-4 text-on-primary" onClick={() => (setEditing(false), setPicked(null))}>
            おわる
          </button>
        </div>
      )}

      <div ref={box} className="flex justify-center">
        <CanvasBoard
          canvas={canvas}
          items={pageItems}
          displayWidth={width}
          pageColor={pageColor}
          selectedId={picked}
          onCanvasTap={editing ? onCanvasTap : undefined}
          onItemTap={editing ? (id) => setPicked(picked === id ? null : id) : undefined}
        />
      </div>

      <div className="mt-3 flex items-center justify-center gap-4" aria-label={`${page} / ${pageCount} ページ`}>
        <button aria-label="前のページ" className="flex h-11 w-11 items-center justify-center text-xl disabled:opacity-25" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          ‹
        </button>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: pageCount }, (_, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i + 1 === page ? "bg-ink" : "bg-fill shadow-[inset_0_0_0_1px_var(--t-line)]"}`} />
          ))}
        </div>
        <span className="w-10 text-center text-xs text-ink-3">
          {page} / {pageCount}
        </span>
        <button aria-label="次のページ" className="flex h-11 w-11 items-center justify-center text-xl disabled:opacity-25" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
          ›
        </button>
      </div>

      {editable && !editing && (
        <div className="mt-4 flex flex-col items-center gap-3">
          <button type="button" className="btn-big" onClick={() => setEditing(true)}>
            シールをはる
          </button>
          <small className="fnote">このシール帳の帳面は「{bookName}」で決まっています</small>
        </div>
      )}

      {editing && (
        <>
          {hint && <p className="mt-2 text-center text-xs text-sub">{hint}{pending && "（保存中…）"}</p>}
          {picked && pickedIsPlaced && (
            <div className="mt-2 flex justify-center">
              <button className="btn-pill text-accent-ink" disabled={pending} onClick={() => run(() => removeSticker(picked))}>
                はがす（保管に戻す）
              </button>
            </div>
          )}
          {message && (
            <div className="mt-3">
              <Notice kind="error">{message}</Notice>
            </div>
          )}
          <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-t-[18px] bg-surface px-5 pb-4 pt-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
            <div className="mb-2.5 flex items-baseline justify-between">
              <b className="text-sm font-semibold">このページに貼る</b>
              <span className="text-xs text-ink-3">貼っていない {storage.length} 枚</span>
            </div>
            {storage.length === 0 ? (
              <p className="rounded-m bg-fill px-3 py-4 text-center text-[13px] text-sub">貼れるシールがありません。パックを開けると、ここに出ます。</p>
            ) : (
              <ul className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1">
                {groups.map(({ first: s, count }) => (
                  <li key={s.sticker_id} className="flex-none">
                    <button
                      type="button"
                      aria-pressed={picked === s.sticker_id}
                      className={`relative grid h-[72px] w-[72px] place-items-center rounded-m bg-tile ${picked === s.sticker_id ? "shadow-[0_0_0_2px_var(--t-surface),0_0_0_3.5px_var(--t-ink)]" : ""}`}
                      onClick={() => setPicked(picked === s.sticker_id ? null : s.sticker_id)}
                    >
                      <StickerView name={s.name} imagePath={s.image_path} w={s.w} h={s.h} fixed={60} />
                      {count > 1 && <span className="absolute bottom-1 right-1.5 font-num text-[10px] text-ink-3">×{count}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
