"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveProfileBg } from "@/client/mutations";
import { useMe, useSetting, useShowcase, useStickers } from "@/client/queries";
import { placeCentered } from "@/domain/canvas";
import type { CanvasItem } from "@/domain/types";
import { Avatar, Button, Loading, Notice, useToast } from "@/ui";
import { Canvas } from "../book/Canvas";
import { Tray } from "../book/Tray";

/**
 * 名刺をととのえる（画面案 E01・E01m・E01f）：名刺のボードに、持っているシールを飾る。
 * 手元で並べて「保存」で決める（シールは保管・シール帳から消えない）。名前に重なると薄く見える
 */
export function BoardEditScreen() {
  const router = useRouter();
  const toast = useToast();
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const showcase = useShowcase(uid);
  const opened = useStickers(uid, "opened");
  const canvasQ = useSetting<{ w: number; h: number }>("profile_bg_canvas");
  const maxQ = useSetting<number>("profile_bg_max");
  const [items, setItems] = useState<CanvasItem[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(290);
  useEffect(() => {
    if (showcase.data && items === null) setItems(showcase.data.background);
  }, [showcase.data, items]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth - 60, 320)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [items === null]);

  const p = me.data?.profile;
  if (!p || !items || !opened.data) return <Loading error={me.error ?? showcase.error ?? opened.error} />;
  const canvas = canvasQ.data ?? { w: 360, h: 480 };
  const max = maxQ.data ?? 20;
  const candidates = opened.data.map((s) => ({ sticker_id: s.id, name: s.type.name, image_path: s.type.image_path, w: s.type.width, h: s.type.height }));
  const pickedItem = items.find((i) => i.sticker_id === picked) ?? candidates.find((c) => c.sticker_id === picked) ?? null;
  const placed = items.some((i) => i.sticker_id === picked);
  const unused = candidates.filter((c) => !items.some((i) => i.sticker_id === c.sticker_id));
  const scale = width / canvas.w;

  const onTap = (x: number, y: number) => {
    if (!pickedItem) return;
    if (!placed && items.length >= max) return setMsg(`名刺に飾れるのは${max}枚までです`);
    const pos = placeCentered(x, y, { w: pickedItem.w, h: pickedItem.h }, canvas);
    if (!pos) return;
    const next = { ...pickedItem, ...pos };
    setItems([...items.filter((i) => i.sticker_id !== next.sticker_id), next]);
    setPicked(null);
    setMsg(null);
  };
  const save = () =>
    start(async () => {
      const r = await saveProfileBg(items);
      if (r?.ok) {
        toast("名刺を保存しました");
        router.push("/me");
      } else setMsg(r?.message ?? "保存できませんでした");
    });

  return (
    <div className="pb-[190px]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-paper px-4">
        <button type="button" onClick={() => router.back()} className="text-sm text-ink-2">
          キャンセル
        </button>
        <h1 className="font-figure text-base font-semibold tracking-[0.04em]">名刺をととのえる</h1>
        <Button size="sm" onClick={save} disabled={pending}>
          保存
        </Button>
      </header>
      <div ref={box} className="flex justify-center pt-1">
        <div className="relative overflow-hidden rounded-[14px] bg-surface shadow-[0_0_0_1px_var(--t-hair),0_10px_30px_rgba(43,39,34,.08)]">
          <Canvas canvas={canvas} items={items} width={width} color="#ffffff" selectedId={picked} onTap={onTap} onItemTap={(id) => setPicked(picked === id ? null : id)} />
          {/* 名前と数字（重なると薄く見える目安） */}
          <div className="pointer-events-none absolute inset-x-0 top-[30%] flex flex-col items-center opacity-90" style={{ transform: `scale(${Math.min(1, scale * 1.1)})`, transformOrigin: "top center" }}>
            <Avatar name={p.display_name} url={p.avatar_url} size={72} ring="card" />
            <b className="mt-3 font-figure text-[24px] font-semibold">{p.display_name}</b>
            <span className="text-xs text-ink-2">@{p.handle}</span>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-xs font-semibold">{picked ? (placed ? "移動先を押すか、「外す」" : "飾る場所を押してください") : "どこにでも貼れます。名前に重なると薄く見えます"}</p>
      {picked && placed && (
        <div className="mt-2 flex justify-center">
          <Button
            kind="ghost"
            size="sm"
            onClick={() => {
              setItems(items.filter((i) => i.sticker_id !== picked));
              setPicked(null);
            }}
          >
            外す
          </Button>
        </div>
      )}
      {msg && <Notice kind="error" className="mx-5 mt-3">{msg}</Notice>}
      <Tray title="名刺に飾る" note={`${items.length} / ${max} 枚`} stickers={unused} picked={picked} onPick={setPicked} empty="開けたシールがありません。パックを開けると飾れます。" />
    </div>
  );
}
