"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { placeSticker, presentBook, removeSticker, toggleBookLike } from "@/client/mutations";
import { useBook, useBookLikes, useMe, useStorage } from "@/client/queries";
import { placeCentered } from "@/domain/canvas";
import { Screen } from "@/shell/Screen";
import { Button, Empty, Icon, Loading, Note, Notice, Sheet, bookColor, cx, useAction, useToast } from "@/ui";
import { RecipientField, useRecipient } from "../gift/Recipient";
import { shareUrl } from "../profile/share";
import { Canvas } from "./Canvas";
import { Tray } from "./Tray";

/**
 * シール帳（画面案 B01 見る・B02 はる・B03 貼った）
 * 見る：ページをめくる。持ち主には「シールをはる」。
 * はる：下の帯から保管のシールを選ぶ → ページを押すとそこに貼る（すぐ保存）。貼ったシールを押す → 移動先を押す か「はがす」
 */
export function BookScreen({ id }: { id: string }) {
  const book = useBook(id);
  const me = useMe();
  const editable = !!book.data && me.data?.userId === book.data.book.owner_id;
  const storage = useStorage(editable ? me.data!.userId : null);
  const likes = useBookLikes(id, me.data?.userId ?? null);
  const startEdit = useSearchParams().get("edit") === "1";
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(350);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth, 400)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [book.data]);
  useEffect(() => {
    if (startEdit && editable) setEditing(true);
  }, [startEdit, editable]);

  if (book.data === undefined) return <Screen title="シール帳" back="/stickers"><Loading error={book.error} /></Screen>;
  if (book.data === null)
    return (
      <Screen title="シール帳" back="/stickers">
        <Empty title="シール帳が見つかりません" body="プレゼントされたか、なくなった可能性があります。" />
      </Screen>
    );
  const { book: b, items } = book.data;
  const canvas = { w: b.type.page_w, h: b.type.page_h };
  const tray = (storage.data ?? []).map((s) => ({ sticker_id: s.id, name: s.type.name, image_path: s.type.image_path, w: s.type.width, h: s.type.height }));
  const pickedItem = tray.find((s) => s.sticker_id === picked) ?? items.find((i) => i.sticker_id === picked) ?? null;
  const pickedPlaced = !!items.find((i) => i.sticker_id === picked);

  const run = (fn: () => Promise<{ ok: boolean; message: string } | null>) =>
    start(async () => {
      const r = await fn();
      setMsg(r?.ok ? null : (r?.message ?? "うまくいきませんでした。もう一度押してください。"));
      if (r?.ok) setPicked(null);
    });
  const onTap = (x: number, y: number) => {
    if (!editing || !picked || !pickedItem) return;
    const pos = placeCentered(x, y, { w: pickedItem.w, h: pickedItem.h }, canvas);
    if (!pos) return setMsg("このシールはページより大きいため貼れません");
    run(() => placeSticker({ stickerId: picked, bookId: b.id, page, ...pos }));
  };

  const right = !editing && (
    <span className="flex items-center">
      <button
        type="button"
        aria-label="いいね"
        disabled={editable || !me.data?.userId}
        onClick={() => void toggleBookLike(b.id)}
        className={cx("h-11 px-2 text-[13px] tabular-nums", likes.data?.liked ? "text-accent" : "text-ink-2")}
      >
        {likes.data?.liked ? "♥" : "♡"} {likes.data?.count ?? 0}
      </button>
      <button type="button" aria-label="その他" onClick={() => setMenu(true)} className="grid h-11 w-11 place-items-center opacity-80">
        <Icon name="more" />
      </button>
    </span>
  );

  return (
    <Screen title={b.type.name} back={editing ? undefined : "/stickers"} balance="none" right={right}>
      {editing && (
        <div className="bleed gutter -mt-1.5 mb-3 flex h-12 items-center justify-between border-b border-hair">
          <span className="text-[13px] text-ink-2">
            {page} / {b.type.page_count} ページ
          </span>
          <Button size="sm" onClick={() => (setEditing(false), setPicked(null))}>
            おわる
          </Button>
        </div>
      )}
      <div ref={box} className={cx("flex justify-center", editing && "pb-[150px]")}>
        <Canvas
          canvas={canvas}
          items={items.filter((i) => i.page === page)}
          width={width}
          color={bookColor(b.type.theme)}
          dotted
          selectedId={picked}
          onTap={editing ? onTap : undefined}
          onItemTap={editing ? (sid) => setPicked(picked === sid ? null : sid) : undefined}
          className="rounded-[3px_8px_8px_3px] shadow-[inset_8px_0_0_rgba(0,0,0,0.06),0_14px_34px_rgba(43,39,34,0.14)]"
        />
      </div>

      <div className="mt-4 flex items-center justify-center gap-6">
        <button type="button" aria-label="前のページ" disabled={page <= 1} onClick={() => setPage(page - 1)} className="grid h-11 w-11 place-items-center text-ink-2 disabled:opacity-25">
          <Icon name="back" size={20} />
        </button>
        <span className="text-[13px] text-ink-3 tabular-nums">
          <b className="figure mr-0.5 text-base text-ink">{page}</b>/ {b.type.page_count}
        </span>
        <button type="button" aria-label="次のページ" disabled={page >= b.type.page_count} onClick={() => setPage(page + 1)} className="grid h-11 w-11 place-items-center text-ink-2 disabled:opacity-25">
          <Icon name="chev" size={20} />
        </button>
      </div>

      {editable && !editing && (
        <>
          <Button size="lg" className="mt-4" onClick={() => setEditing(true)}>
            シールをはる
          </Button>
          <Note className="text-center">このシール帳の帳面は「{b.type.name}」で決まっています</Note>
        </>
      )}
      {editing && (
        <>
          <p className="mt-1 text-center text-xs text-ink-2">
            {picked ? (pickedPlaced ? "移動先を押すか、「はがす」" : "貼る場所を押してください") : "下からシールを選ぶか、貼ってあるシールを押す"}
            {pending && "（保存中…）"}
          </p>
          {picked && pickedPlaced && (
            <div className="mt-2 flex justify-center">
              <Button kind="ghost" size="sm" disabled={pending} onClick={() => run(() => removeSticker(picked))}>
                はがす（保管に戻す）
              </Button>
            </div>
          )}
          {msg && <Notice kind="error" className="mt-3">{msg}</Notice>}
          <Tray title="このページに貼る" note={`貼っていない ${tray.length} 枚`} stickers={tray} picked={picked} onPick={setPicked} empty="貼れるシールがありません。パックを開けると、ここに出ます。" />
        </>
      )}

      <BookMenu
        open={menu}
        onClose={() => setMenu(false)}
        bookId={b.id}
        name={b.type.name}
        owner={editable}
        onShare={async () => {
          if (await shareUrl(`/stickers/books/${b.id}`, `${b.type.name}｜推されーと`)) toast("リンクをコピーしました");
        }}
      />
    </Screen>
  );
}

function BookMenu({ open, onClose, bookId, name, owner, onShare }: { open: boolean; onClose: () => void; bookId: string; name: string; owner: boolean; onShare: () => void }) {
  const [present, setPresent] = useState(false);
  const r = useRecipient();
  const act = useAction(presentBook);
  const toast = useToast();
  return (
    <Sheet open={open} onClose={onClose} title={name}>
      <div className="flex flex-col gap-2.5">
        <Button kind="secondary" onClick={onShare}>
          シェアする
        </Button>
        {owner && !present && (
          <Button kind="ghost" onClick={() => setPresent(true)}>
            このシール帳をプレゼントする
          </Button>
        )}
      </div>
      {present && (
        <div className="mt-2">
          <Note>貼ってあるシールは先にはがしてください。プレゼントすると手元からなくなります。</Note>
          <RecipientField r={r} />
          {act.result && !act.result.ok && <Notice kind="error" className="mt-3">{act.result.message}</Notice>}
          <Button
            size="lg"
            className="mt-4"
            disabled={!r.ok || act.pending}
            onClick={async () => {
              const res = await act.run({ bookId, to: r.to });
              if (res?.ok) {
                toast(res.message ?? "プレゼントしました");
                onClose();
              }
            }}
          >
            {r.ok ? `${r.name}にプレゼントする` : "プレゼントする"}
          </Button>
        </div>
      )}
    </Sheet>
  );
}
