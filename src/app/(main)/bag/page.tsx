"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Confirm, Notice, Sheet } from "@/components/ui";
import { openSticker, sendGift } from "@/client/mutations";
import { useBooks, useMe, useStickers, useStorage, useUnreadGifts } from "@/client/queries";
import { RecipientFields, useToParam } from "@/features/gift/RecipientFields";
import { BagTabs, PackCover } from "@/features/stickers/parts";
import { groupByType } from "@/domain/group";
import type { Sticker } from "@/domain/types";

// バッグ（画面案 N02）：未開封のパックを選んで、開ける か 贈る。開けたら O02（開いた）のシートを出す
export default function BagPage() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const sealed = useStickers(uid, "sealed");
  const unread = useUnreadGifts(uid);
  const storage = useStorage(uid);
  const books = useBooks(uid);
  const toParam = useToParam();
  const groups = groupByType(sealed.data ?? [], (x) => (x.gifted ? "g" : ""));
  const [selKey, setSelKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState<Sticker | null>(null);
  const [gift, setGift] = useState(false);
  useEffect(() => {
    if (toParam) setGift(true);
  }, [toParam]);

  const sel = groups.find((g) => g.first.id === selKey) ?? groups[0];
  const s = sel?.first;

  const doOpen = async () => {
    if (!s) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("requestId", crypto.randomUUID());
    fd.set("stickerId", s.id);
    const r = await openSticker(fd);
    setBusy(false);
    setConfirm(false);
    if (r?.ok) {
      setOpened(s);
      setSelKey(null);
    } else setError(r?.message ?? "開けられませんでした。通信をたしかめて、もう一度押してください。");
  };

  return (
    <>
      <BagTabs active="sealed" sealed={sealed.data?.length} gifts={unread.data ?? undefined} stock={storage.data?.length} />
      {!sealed.data ? (
        <Loading error={sealed.error} />
      ) : groups.length === 0 ? (
        <div className="empty-c">
          <b>未開封のパックはありません</b>
          <p>SHOPで買ったり、ギフトで届いたりすると、ここに入ります。</p>
          <div className="two-btn">
            <Link className="btn-ink" href="/shop">
              SHOPで探す
            </Link>
            <Link className="btn-line" href="/stickers/storage">
              保管を見る
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="packs">
            {groups.map(({ first, count }) => (
              <button key={first.id} type="button" className={`pack${first.id === s?.id ? " sel-p" : ""}`} onClick={() => setSelKey(first.id)} aria-pressed={first.id === s?.id}>
                <PackCover typeId={first.type_id} name={first.type.name} />
                <b>
                  {first.type.name}
                  {count > 1 && <small style={{ marginLeft: 4, fontWeight: 400, color: "var(--ink-3)" }}>×{count}</small>}
                </b>
                {first.gifted && <small style={{ marginTop: -6, fontSize: 10, color: "var(--ink-3)", textAlign: "center" }}>もらったギフト</small>}
              </button>
            ))}
          </div>
          {error && (
            <div style={{ marginTop: 16 }}>
              <Notice kind="error">{error}</Notice>
            </div>
          )}
          {s && (
            <div className="two-btn" style={{ marginTop: 16 }}>
              <button type="button" className="btn-ink" onClick={() => setConfirm(true)}>
                {s.type.name.slice(0, 8)}を開ける
              </button>
              <button type="button" className="btn-line" disabled={s.gifted} onClick={() => setGift(true)}>
                {s.gifted ? "もらったギフトは贈れません" : `${s.type.name.slice(0, 8)}を贈る`}
              </button>
            </div>
          )}
        </>
      )}

      {!!unread.data && (
        <Link className="gnote" href="/gifts">
          <span>ギフトが{unread.data}件届いています</span>
          <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      )}

      <Confirm
        open={confirm}
        title={`${s?.type.name ?? ""}を開けますか？`}
        body="開けると戻せません。ギフトにも使えなくなります。"
        okLabel="開ける"
        busy={busy}
        onOk={doOpen}
        onCancel={() => setConfirm(false)}
      />

      <Sheet open={!!opened} onClose={() => setOpened(null)}>
        {opened && (
          <div className="flex flex-col items-center pb-2 text-center">
            <span className="text-xs tracking-[0.2em] text-ink-3">開いた</span>
            <div className="my-4 [filter:var(--t-sticker-shadow)]">
              <StickerView name={opened.type.name} imagePath={opened.type.image_path} w={opened.type.width} h={opened.type.height} fixed={168} />
            </div>
            <b className="figure text-2xl">{opened.type.name}</b>
            <p className="mt-1 text-xs text-ink-3">
              No.{String(opened.serial_no).padStart(4, "0")} ・ 魅力値 {opened.type.charm} ・ 保管に入りました
            </p>
            <div className="mt-5 flex w-full gap-2.5">
              {books.data?.[0] ? (
                <Link href={`/stickers/books/${books.data[0].id}`} className="btn-sub flex-1">
                  シール帳に貼る
                </Link>
              ) : (
                <Link href="/stickers/storage" className="btn-sub flex-1">
                  保管を見る
                </Link>
              )}
              <button type="button" className="btn-big flex-1" onClick={() => setOpened(null)}>
                {(sealed.data?.length ?? 0) > 0 ? "つづけて開ける" : "とじる"}
              </button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={gift && !!s && !s.gifted} onClose={() => setGift(false)} title={`${s?.type.name ?? ""}を贈る`}>
        {s && (
          <ActionForm action={sendGift} className="flex flex-col gap-3" onDone={(r) => r?.ok && setTimeout(() => setGift(false), 1200)}>
            <input type="hidden" name="stickerId" value={s.id} />
            {toParam && <Notice>{toParam} さんへのお礼に贈ります。</Notice>}
            <RecipientFields withMessage />
            <button type="submit" className="btn-big">
              未開封のまま贈る
            </button>
            <p className="fnote">贈ったシールは戻せません。相手が開けるまで中身は見えません。</p>
          </ActionForm>
        )}
      </Sheet>
    </>
  );
}
