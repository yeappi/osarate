"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { openSticker } from "@/client/mutations";
import { useBooks, useDex, useMe, useStickers } from "@/client/queries";
import { DEXES } from "@/config/app";
import type { Sticker } from "@/domain/types";
import { Icon, Pack, StickerArt, cx } from "@/ui";
import { rarityName } from "../shop/listing";

type Got = { s: Sticker; isNew: boolean };
const short = (n: string) => n.replace(/のパック$/, "");
const DARK = "fixed inset-0 z-50 flex flex-col bg-[radial-gradient(120%_80%_at_50%_35%,#2b2722_0%,#141210_70%)] text-[#f3ede2]";
const LIGHT_BTN = "grid h-[46px] place-items-center rounded-full px-5 text-sm font-semibold shadow-[inset_0_0_0_1px_rgba(243,237,226,.5)]";
const MAIN_BTN = "h-[46px] rounded-full bg-[#f3ede2] text-sm font-semibold text-[#1b1b1d] disabled:opacity-50";

/**
 * 開封（画面案 O01 なぞって開ける・O01m・O02 出た・O02d ダブり・O03 最後の1枚・O04 どこに飾る・O05 まとめて開けた）
 * queue は開ける順の未開封パック（最初が選んだもの）
 */
export function OpenFlow({ queue, onClose }: { queue: Sticker[]; onClose: () => void }) {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const opened = useStickers(uid, "opened");
  const books = useBooks(uid);
  const owned = useRef<Set<number> | null>(null);
  if (!owned.current && opened.data) owned.current = new Set(opened.data.map((s) => s.type_id));
  // 図鑑の進み具合（開ける前の数を覚えておく。開けるたびに取り直されるので）
  const dexMain = useDex(uid, "main");
  const dexElite = useDex(uid, "elite");
  const dexBase = useRef<Record<string, { owned: number; total: number }> | null>(null);
  if (!dexBase.current && dexMain.data && dexElite.data)
    dexBase.current = {
      main: { owned: dexMain.data.filter((e) => e.owned).length, total: dexMain.data.length },
      elite: { owned: dexElite.data.filter((e) => e.owned).length, total: dexElite.data.length },
    };
  const [i, setI] = useState(0);
  const [got, setGot] = useState<Got[]>([]);
  const [phase, setPhase] = useState<"pack" | "burst" | "reveal" | "place" | "summary">("pack");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const cur = queue[i];
  const lastGot = got[got.length - 1];
  const isLast = i >= queue.length - 1;

  const openOne = async (s: Sticker) => {
    const r = await openSticker((() => {
      const fd = new FormData();
      fd.set("requestId", crypto.randomUUID());
      fd.set("stickerId", s.id);
      return fd;
    })());
    if (!r?.ok) throw new Error(r?.message || "通信が切れたようです。");
    const set = owned.current ?? new Set<number>();
    const isNew = !set.has(s.type_id);
    set.add(s.type_id);
    owned.current = set;
    return { s, isNew };
  };
  const open = async () => {
    if (!cur || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const g = await openOne(cur);
      setGot((v) => [...v, g]);
      // 開いた直後（画面案 O01o）を少し見せてから、出たシールへ
      setPhase("burst");
      setTimeout(() => setPhase((p) => (p === "burst" ? "reveal" : p)), 900);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const openAll = async () => {
    if (busy) return;
    setBusy(true);
    setErr(null);
    const res: Got[] = [];
    try {
      for (const s of queue.slice(i)) res.push(await openOne(s));
    } catch (e) {
      setErr((e as Error).message);
    }
    setGot((v) => [...v, ...res]);
    setI(queue.length - 1);
    setBusy(false);
    if (res.length) setPhase("summary");
  };

  const close = (
    <button type="button" onClick={onClose} aria-label="閉じる" className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center opacity-80">
      <Icon name="close" />
    </button>
  );

  if (phase === "pack" && cur)
    return (
      <div className={DARK} role="dialog" aria-modal="true" aria-label="パックを開ける">
        {close}
        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col items-center px-5 pt-16 text-center">
          <Tear name={short(cur.type.name)} typeId={cur.type_id} onTorn={open} disabled={busy} />
          <p className="mt-2 text-xs opacity-70">
            {i + 1}つめ（のこり {queue.length - i - 1}）
          </p>
          <div className="mt-auto mb-[max(30px,env(safe-area-inset-bottom))] grid w-full grid-cols-2 gap-2.5">
            <button type="button" className={LIGHT_BTN} onClick={open} disabled={busy}>
              {busy ? "開けています…" : "タップで開ける"}
            </button>
            <button type="button" className={LIGHT_BTN} onClick={openAll} disabled={busy}>
              すべて開ける
            </button>
          </div>
        </div>
        {/* 開けられなかった（画面案 O01x）。パックは減っていない */}
        {err && (
          <div className="absolute inset-x-7 top-[300px] z-10 rounded-[20px] bg-[#181613]/95 px-[22px] pb-[22px] pt-[26px] text-center shadow-[0_0_0_1px_rgba(243,237,226,.16),0_20px_50px_rgba(0,0,0,.5)]">
            <b className="block font-figure text-[19px] tracking-[0.06em]">開けられませんでした</b>
            <p className="mb-[18px] mt-3 text-[13px] leading-[1.8] text-[#f3ede2]/75">
              {err}
              <br />
              パックは減っていません。
            </p>
            <div className="flex gap-2.5">
              <button type="button" onClick={onClose} className="h-11 flex-1 rounded-full text-sm font-semibold shadow-[inset_0_0_0_1px_rgba(243,237,226,.3)]">
                とじる
              </button>
              <button type="button" onClick={open} disabled={busy} className="h-11 flex-1 rounded-full bg-[#f3ede2] text-sm font-semibold text-[#15120e]">
                もう一度
              </button>
            </div>
          </div>
        )}
      </div>
    );

  if (phase === "burst" && lastGot)
    return (
      <div className={DARK} role="dialog" aria-modal="true" aria-label="開いた" onClick={() => setPhase("reveal")}>
        <div className="absolute inset-0 bg-[radial-gradient(60%_40%_at_50%_46%,rgba(214,178,110,.28),transparent_70%)]" />
        <div className="absolute inset-x-0 top-[150px] h-[420px] animate-[burst_.9s_ease-out_both] bg-[radial-gradient(50%_50%_at_50%_50%,rgba(255,244,214,.85),rgba(214,178,110,.35)_45%,transparent_72%)]" />
        <div className="relative mx-auto mt-[196px] w-[150px] animate-[rise_.9s_ease-out_both]">
          <StickerArt name={lastGot.s.type.name} path={lastGot.s.type.image_path} className="w-[150px] -rotate-4" />
        </div>
      </div>
    );

  if ((phase === "reveal" || phase === "place") && lastGot)
    return (
      <div className={DARK} role="dialog" aria-modal="true" aria-label="開いたシール">
        {close}
        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col items-center px-5 pt-[60px] text-center">
          {queue.length > 1 && (
            <span className="text-[13px] tracking-[0.1em] opacity-80">
              <b className="text-base">{got.length}</b> / {queue.length}
            </span>
          )}
          <span className={cx("mt-5 rounded-full px-3 py-0.5 text-[11px] tracking-[0.2em]", lastGot.isNew ? "text-[#e9c46a] shadow-[inset_0_0_0_1px_#e9c46a]" : "text-[#f3ede2]/70 shadow-[inset_0_0_0_1px_rgba(243,237,226,.4)]")}>
            {lastGot.isNew ? "NEW" : "ダブり"}
          </span>
          <b className="mt-3.5 font-figure text-[26px] font-semibold tracking-[0.04em]">{lastGot.s.type.name}</b>
          <span className="mt-1 text-xs tracking-[0.3em] text-[#e9c46a]">{rarityName(lastGot.s.type.rarity)}</span>
          <div className="grid flex-1 place-items-center py-6">
            <StickerArt name={lastGot.s.type.name} path={lastGot.s.type.image_path} className="max-h-[280px] w-[250px] drop-shadow-[0_20px_40px_rgba(0,0,0,.5)]" />
          </div>
          {lastGot.isNew && dexBase.current?.[lastGot.s.type.dex_id] && (() => {
            const d = dexBase.current![lastGot.s.type.dex_id];
            const after = d.owned + got.filter((g) => g.isNew && g.s.type.dex_id === lastGot.s.type.dex_id).length;
            const name = DEXES.find((x) => x.slug === lastGot.s.type.dex_id)?.name ?? "";
            return (
              <p className="mb-2 text-xs tracking-[0.08em] opacity-80">
                {name}図鑑　{after - 1} → <b className="text-[#e9c46a]">{after}</b> / {d.total} 種
              </p>
            );
          })()}
          <p className="mb-6 text-[13px] opacity-80">
            No.{String(lastGot.s.serial_no).padStart(4, "0")} ・ 魅力値 {lastGot.s.type.charm}
            {!lastGot.isNew && "・ダブりは贈ったり、飾ったりできます"}
          </p>
          <div className="mb-[max(30px,env(safe-area-inset-bottom))] grid w-full grid-cols-[auto_1fr] gap-2.5">
            {isLast ? (
              <>
                <button type="button" className={LIGHT_BTN} onClick={onClose}>
                  あとで
                </button>
                <button type="button" className={MAIN_BTN} onClick={() => setPhase("place")}>
                  このシールを飾る
                </button>
              </>
            ) : (
              <>
                <Link href="/stickers/storage" className={LIGHT_BTN}>
                  保管へ
                </Link>
                <button type="button" className={MAIN_BTN} onClick={() => (setI(i + 1), setPhase("pack"))}>
                  次のパックを開ける
                </button>
              </>
            )}
          </div>
        </div>
        {phase === "place" && <PlaceSheet s={lastGot.s} bookId={books.data?.[0]?.id ?? null} bookName={books.data?.[0]?.type.name ?? null} onClose={onClose} />}
      </div>
    );

  if (phase === "summary" || (phase === "place" && !lastGot)) {
    const nNew = got.filter((g) => g.isNew).length;
    return (
      <div className={DARK} role="dialog" aria-modal="true" aria-label="開けたシール">
        {close}
        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col items-center overflow-y-auto px-5 pt-16 text-center">
          <b className="font-figure text-[26px] font-semibold tracking-[0.06em]">{got.length}枚 出ました</b>
          <span className="mt-1 text-xs tracking-[0.2em] opacity-70">
            NEW {nNew}　ダブり {got.length - nNew}
          </span>
          {err && <p className="mt-3 text-sm text-[#ffb4a8]">{err}</p>}
          <div className="mt-6 grid w-full grid-cols-3 gap-2.5">
            {got.map((g) => (
              <div key={g.s.id} className="relative flex flex-col items-center gap-2 rounded-l bg-white/5 px-2 pb-3 pt-7 shadow-[inset_0_0_0_1px_rgba(243,237,226,.15)]">
                <span className={cx("absolute left-2 top-2 rounded-full px-2 text-[9px] tracking-[0.1em]", g.isNew ? "text-[#e9c46a] shadow-[inset_0_0_0_1px_#e9c46a]" : "opacity-70 shadow-[inset_0_0_0_1px_rgba(243,237,226,.4)]")}>
                  {g.isNew ? "NEW" : "ダブり"}
                </span>
                <span className="flex h-20 w-full items-center justify-center">
                  <StickerArt thumb name={g.s.type.name} path={g.s.type.image_path} />
                </span>
                <span className="text-[11px] leading-tight opacity-85">{g.s.type.name}</span>
              </div>
            ))}
          </div>
          <div className="mt-auto mb-[max(30px,env(safe-area-inset-bottom))] grid w-full grid-cols-[auto_1fr] gap-2.5 pt-8">
            <Link href="/stickers/storage" className={LIGHT_BTN}>
              保管へ
            </Link>
            <button type="button" className={MAIN_BTN} onClick={() => setPhase("place")}>
              飾る先を選ぶ
            </button>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

/** なぞって開ける（画面案 O01・O01m）：上の点から右へなぞると、点線にそって切れる */
function Tear({ name, typeId, onTorn, disabled }: { name: string; typeId: number; onTorn: () => void; disabled?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const done = useRef(false);
  const down = (e: React.PointerEvent) => {
    if (disabled || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    (e.target as Element).setPointerCapture(e.pointerId);
    done.current = false;
    const move = (ev: PointerEvent) => {
      const v = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      setP(v);
      if (v > 0.8 && !done.current) {
        done.current = true;
        onTorn();
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!done.current) setP(0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div className="flex flex-col items-center">
      <div ref={ref} onPointerDown={down} className="relative w-[230px] touch-none select-none pt-6">
        <div className={cx("transition-transform", p > 0.8 && "-rotate-2")}>
          <Pack typeId={typeId} name={name} big className="w-[230px]" />
        </div>
        {/* 切り取り線となぞる点 */}
        <div className="absolute left-[-14px] right-[-14px] top-[62px] h-px border-t border-dashed border-white/50" />
        <span className="absolute top-[54px] h-4 w-4 -translate-x-1/2 rounded-full bg-white shadow-[0_0_14px_rgba(255,255,255,.9)]" style={{ left: `calc(-14px + ${p} * (100% + 28px))` }} />
        {p > 0 && <div className="absolute left-[-14px] top-[61px] h-[3px] rounded bg-white/90 shadow-[0_0_10px_rgba(255,255,255,.8)]" style={{ width: `calc(${p} * (100% + 28px))` }} />}
      </div>
      <p className="mt-7 text-[13px] tracking-[0.1em] opacity-85">{p > 0 ? "そのまま 右へ" : "● から右へ なぞって 開ける"}</p>
    </div>
  );
}

/** どこに飾る？（画面案 O04） */
function PlaceSheet({ s, bookId, bookName, onClose }: { s: Sticker; bookId: string | null; bookName: string | null; onClose: () => void }) {
  const opt = "flex items-center gap-3.5 rounded-l bg-surface p-4 text-left shadow-[0_0_0_1px_var(--t-hair)]";
  return (
    <div className="absolute inset-x-0 bottom-0 rounded-t-[22px] bg-[#f6f1e7] px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 text-center text-ink">
      <b className="block text-base">どこに飾る？</b>
      <span className="text-xs text-ink-3">{s.type.name}</span>
      <div className="mt-4 flex flex-col gap-2.5">
        <Link href={`/me/edit?add=${s.id}`} className={opt}>
          <span className="h-12 w-10 flex-none rounded-[4px] bg-white shadow-[0_0_0_1px_var(--t-hair)]" />
          <span>
            <b className="block text-sm">名刺に飾る</b>
            <span className="text-xs text-ink-3">ほかの人が最初に見る場所。シール帳にも残ります</span>
          </span>
        </Link>
        {bookId && (
          <Link href={`/stickers/books/${bookId}?add=${s.id}`} className={opt}>
            <span className="h-12 w-10 flex-none rounded-[3px_5px_5px_3px] bg-[#d9c7a8]" />
            <span>
              <b className="block text-sm">シール帳に貼る</b>
              <span className="text-xs text-ink-3">{bookName}</span>
            </span>
          </Link>
        )}
      </div>
      <button type="button" onClick={onClose} className="mt-4 text-[13px] text-ink-2">
        あとで（保管に入れておく）
      </button>
    </div>
  );
}
