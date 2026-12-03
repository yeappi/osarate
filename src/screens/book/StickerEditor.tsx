"use client";

import { useEffect, useRef, useState } from "react";
import { placeCentered, type Size } from "@/domain/canvas";
import type { CanvasItem } from "@/domain/types";
import { Button, Icon, Notice, StickerArt, cx } from "@/ui";
import { Tray, type TraySticker } from "./Tray";

export type EditItem = CanvasItem & { page: number };

/**
 * シールを貼る・飾る編集（画面案 B02・B02d・B03・E01・E01m）。シール帳のページと名刺のボードで共通。
 * - 下の帯からシールを選ぶ → ページに薄く仮置き → 押した所に貼る（もう一度選ぶとやめる）
 * - 貼ったシールはドラッグで動かす。下の帯に落とすとはがす（保管に戻る）
 * - 選んだシールの操作は「はがす」だけ（名刺は「前へ・うしろへ」も）
 * - 変えるたびに「○○を貼りました・元に戻す」。「保存」までは手元だけで変わる
 */
export function StickerEditor({
  title,
  canvas,
  color,
  dotted,
  pageCount = 1,
  startPage = 1,
  initial,
  candidates,
  max,
  layers,
  overlay,
  initialPick,
  trayTitle,
  emptyTray,
  onCancel,
  onSave,
}: {
  title: string;
  canvas: Size;
  color: string;
  dotted?: boolean;
  pageCount?: number;
  startPage?: number;
  initial: EditItem[];
  candidates: TraySticker[];
  max?: number;
  layers?: boolean;
  overlay?: (scale: number) => React.ReactNode;
  initialPick?: string | null;
  trayTitle: string;
  emptyTray: React.ReactNode;
  onCancel: () => void;
  onSave: (items: EditItem[], last: EditItem | null) => Promise<string | null>;
}) {
  const [items, setItems] = useState<EditItem[]>(initial);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [history, setHistory] = useState<{ items: EditItem[]; msg: string }[]>([]);
  const [page, setPage] = useState(startPage);
  const [sel, setSel] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(initialPick ?? null);
  const [drag, setDrag] = useState<{ id: string; overTray: boolean } | null>(null);
  const [last, setLast] = useState<EditItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(330);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth, 380, ((window.innerHeight - 290) * canvas.w) / canvas.h)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvas.w, canvas.h]);
  const scale = width / canvas.w;
  const placedIds = new Set(items.map((i) => i.sticker_id));
  const tray = candidates.filter((c) => !placedIds.has(c.sticker_id));
  const picked = tray.find((c) => c.sticker_id === pick) ?? null;
  const onPage = items.filter((i) => i.page === page);
  const lastMsg = history[history.length - 1]?.msg;

  const commit = (next: EditItem[], msg: string, placed: EditItem | null = null) => {
    setHistory((h) => [...h.slice(-19), { items, msg }]);
    setItems(next);
    if (placed) setLast(placed);
  };
  const undo = () => {
    const h = history[history.length - 1];
    if (!h) return;
    setItems(h.items);
    setHistory(history.slice(0, -1));
    setSel(null);
  };
  const remove = (id: string) => {
    const it = items.find((i) => i.sticker_id === id);
    if (!it) return;
    commit(items.filter((i) => i.sticker_id !== id), `${it.name}をはがしました（保管に戻しました）`);
    setSel(null);
  };
  const order = (id: string, dir: 1 | -1) => {
    const i = items.findIndex((x) => x.sticker_id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    commit(next, dir > 0 ? "前へ出しました" : "うしろへ下げました");
  };

  // 台紙を押した所（論理座標）
  const pointOf = (e: { clientX: number; clientY: number }) => {
    const r = board.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.w, y: ((e.clientY - r.top) / r.height) * canvas.h };
  };
  const placeAt = (cx: number, cy: number) => {
    if (!picked) return;
    if (max && items.length >= max) return setErr(`飾れるのは${max}枚までです`);
    const pos = placeCentered(cx, cy, picked, canvas);
    if (!pos) return setErr("このシールはページより大きいため貼れません");
    const it: EditItem = { ...picked, ...pos, page };
    commit([...items, it], `${picked.name}を貼りました`, it);
    setPick(null);
    setErr(null);
  };

  // ドラッグ（貼ったシールを動かす。下の帯に落とすとはがす）
  const start = (e: React.PointerEvent, it: EditItem) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    const p0 = { x: e.clientX, y: e.clientY }, o = { x: it.x, y: it.y };
    let moved = false;
    const overTray = (y: number) => !!trayRef.current && y > trayRef.current.getBoundingClientRect().top;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - p0.x, dy = ev.clientY - p0.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      setDrag({ id: it.sticker_id, overTray: overTray(ev.clientY) });
      const x = Math.min(Math.max(o.x + dx / scale, -it.w / 2), canvas.w - it.w / 2);
      const y = Math.min(Math.max(o.y + dy / scale, -it.h / 2), canvas.h - it.h / 2);
      setItems((all) => all.map((a) => (a.sticker_id === it.sticker_id ? { ...a, x, y } : a)));
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(null);
      if (!moved) return setSel((s) => (s === it.sticker_id ? null : it.sticker_id));
      const before = items; // ドラッグを始めたときの並び（元に戻す用）
      const cur = itemsRef.current.find((x) => x.sticker_id === it.sticker_id)!;
      if (overTray(ev.clientY)) {
        setHistory((h) => [...h.slice(-19), { items: before, msg: `${it.name}をはがしました（保管に戻しました）` }]);
        setItems(itemsRef.current.filter((x) => x.sticker_id !== it.sticker_id));
        setSel(null);
        return;
      }
      // 動かした：はみ出しは内側に寄せる
      const pos = placeCentered(cur.x + cur.w / 2, cur.y + cur.h / 2, cur, canvas) ?? { x: o.x, y: o.y };
      setHistory((h) => [...h.slice(-19), { items: before, msg: `${it.name}を動かしました` }]);
      setItems(itemsRef.current.map((x) => (x.sticker_id === it.sticker_id ? { ...x, ...pos } : x)));
      setSel(it.sticker_id);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const save = async () => {
    setSaving(true);
    setErr(null);
    const e = await onSave(items, last);
    setSaving(false);
    if (e) setErr(e);
  };
  const selItem = items.find((i) => i.sticker_id === sel && i.page === page);

  return (
    <div className="pb-[190px]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 bg-paper px-4">
        <button type="button" onClick={onCancel} className="text-sm text-ink-2">
          キャンセル
        </button>
        <h1 className="truncate font-figure text-base font-semibold tracking-[0.04em]">
          {title}
          {pageCount > 1 && (
            <span className="ml-1">
              ・{page} / {pageCount}
            </span>
          )}
        </h1>
        <Button size="sm" onClick={save} disabled={saving}>
          {saving ? "保存中…" : "保存"}
        </Button>
      </header>

      <div ref={box} className="flex justify-center px-5 pt-1">
        <div
          ref={board}
          className={cx("relative touch-none overflow-hidden", pageCount > 1 ? "rounded-[3px_8px_8px_3px] shadow-[inset_8px_0_0_rgba(0,0,0,.06),0_14px_34px_rgba(43,39,34,.14)]" : "rounded-[14px] shadow-[0_0_0_1px_var(--t-hair),0_10px_30px_rgba(43,39,34,.08)]")}
          style={{
            width,
            height: canvas.h * scale,
            background: color,
            backgroundImage: dotted ? "radial-gradient(rgba(0,0,0,.09) 1px, transparent 1.2px)" : undefined,
            backgroundSize: dotted ? "14px 14px" : undefined,
          }}
          onClick={(e) => {
            if (picked) {
              const p = pointOf(e);
              placeAt(p.x, p.y);
            } else setSel(null);
          }}
        >
          {overlay?.(scale)}
          {onPage.map((it) => (
            <div
              key={it.sticker_id}
              onPointerDown={(e) => start(e, it)}
              onClick={(e) => e.stopPropagation()}
              className={cx("absolute cursor-grab touch-none", sel === it.sticker_id && "outline-2 outline-offset-2 outline-ink outline-dashed", drag?.id === it.sticker_id && "z-10 scale-105 drop-shadow-xl", drag?.id === it.sticker_id && drag.overTray && "opacity-50")}
              style={{ left: it.x * scale, top: it.y * scale, width: it.w * scale, height: it.h * scale }}
            >
              <StickerArt thumb name={it.name} path={it.image_path} className="pointer-events-none h-full max-h-none w-full max-w-none object-contain" />
            </div>
          ))}
          {picked && (
            <div className="pointer-events-none absolute opacity-60" style={{ left: (canvas.w / 2 - picked.w / 2) * scale, top: (canvas.h / 2 - picked.h / 2) * scale, width: picked.w * scale, height: picked.h * scale }}>
              <StickerArt thumb name={picked.name} path={picked.image_path} className="h-full max-h-none w-full max-w-none object-contain" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-surface">ここをタップして貼る</span>
            </div>
          )}
          {/* 選んだシールの操作（画面案 E01m） */}
          {selItem && !drag && (
            <div className="absolute z-20 flex gap-1" style={{ left: selItem.x * scale, top: Math.max(0, (selItem.y + selItem.h) * scale + 6) }} onClick={(e) => e.stopPropagation()}>
              {layers && (
                <>
                  <button type="button" onClick={() => order(selItem.sticker_id, 1)} className="h-6 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-surface">
                    前へ
                  </button>
                  <button type="button" onClick={() => order(selItem.sticker_id, -1)} className="h-6 rounded-full bg-ink px-2.5 text-[10px] font-semibold text-surface">
                    うしろへ
                  </button>
                </>
              )}
              <button type="button" onClick={() => remove(selItem.sticker_id)} className="h-6 rounded-full bg-surface px-2.5 text-[10px] font-semibold text-err shadow-[inset_0_0_0_1px_var(--t-err)]">
                はがす
              </button>
            </div>
          )}
        </div>
      </div>

      {pageCount > 1 && (
        <div className="mt-2 flex items-center justify-center gap-6">
          <button type="button" aria-label="前のページ" disabled={page <= 1} onClick={() => (setPage(page - 1), setSel(null))} className="grid h-10 w-10 place-items-center text-ink-2 disabled:opacity-25">
            <Icon name="back" size={20} />
          </button>
          <span className="text-[13px] text-ink-3 tabular-nums">
            <b className="figure mr-0.5 text-base text-ink">{page}</b>/ {pageCount}
          </span>
          <button type="button" aria-label="次のページ" disabled={page >= pageCount} onClick={() => (setPage(page + 1), setSel(null))} className="grid h-10 w-10 place-items-center text-ink-2 disabled:opacity-25">
            <Icon name="chev" size={20} />
          </button>
        </div>
      )}

      {lastMsg && !drag && (
        <div className="mt-3 flex justify-center">
          <span className="inline-flex items-center gap-3 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-surface">
            {lastMsg}
            <button type="button" onClick={undo} className="text-surface/80 underline underline-offset-2">
              元に戻す
            </button>
          </span>
        </div>
      )}
      {err && <Notice kind="error" className="mx-5 mt-3">{err}</Notice>}
      <p className="mt-3 text-center text-xs font-semibold text-ink-2">
        {drag ? "ドラッグして動かします" : picked ? "貼る場所をタップしてください（もう一度押すと選択をやめる）" : "シールを選んで、貼る場所をタップ。貼ったシールはドラッグで動かせます"}
      </p>

      <div ref={trayRef}>
        {drag ? (
          <div className={cx("fixed inset-x-0 bottom-0 z-[35] mx-auto max-w-[430px] rounded-t-[18px] bg-surface px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3.5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]")}>
            <b className="text-sm font-semibold">{trayTitle}</b>
            <div className={cx("mt-2.5 rounded-m border-[1.5px] border-dashed py-5 text-center", drag.overTray ? "border-ink bg-fill" : "border-ink-3")}>
              <b className="block text-[13px]">ここに落とすと、はがします</b>
              <span className="text-[11px] text-ink-3">シールはトレイにもどります</span>
            </div>
          </div>
        ) : (
          <Tray title={trayTitle} note={max ? `${items.length} / ${max} 枚` : `貼っていない ${tray.length} 枚`} stickers={tray} picked={pick} onPick={(id) => (setPick(id), setSel(null))} empty={emptyTray} />
        )}
      </div>
    </div>
  );
}
