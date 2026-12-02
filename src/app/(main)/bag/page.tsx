"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Confirm, Empty, Notice, Sheet } from "@/components/ui";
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
    <div>
      <BagTabs active="sealed" sealed={sealed.data?.length} gifts={unread.data ?? undefined} stock={storage.data?.length} />
      {!sealed.data ? (
        <Loading error={sealed.error} />
      ) : groups.length === 0 ? (
        <Empty title="未開封のパックはありません" body="SHOPで買ったり、ギフトで届いたりすると、ここに入ります。">
          <Link href="/shop" className="btn-sub">
            SHOPで探す
          </Link>
          <Link href="/stickers/storage" className="btn-sub">
            保管を見る
          </Link>
        </Empty>
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-3">
            {groups.map(({ first, count }) => {
              const on = first.id === s?.id;
              return (
                <li key={first.id}>
                  <button type="button" onClick={() => setSelKey(first.id)} aria-pressed={on} className="flex w-full flex-col gap-2 text-left">
                    <div className={`rounded-s ${on ? "shadow-[0_0_0_2px_var(--t-bg),0_0_0_3.5px_var(--t-ink)]" : ""}`}>
                      <PackCover typeId={first.type_id} name={first.type.name} />
                    </div>
                    <b className="truncate text-center text-xs font-semibold">
                      {first.type.name}
                      {count > 1 && <span className="ml-1 font-num font-normal text-ink-3">×{count}</span>}
                    </b>
                    {first.gifted && <span className="-mt-1.5 text-center text-[10px] text-ink-3">もらったギフト</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          {error && (
            <div className="mt-4">
              <Notice kind="error">{error}</Notice>
            </div>
          )}
          {s && (
            <div className="mt-4 flex gap-2.5">
              <button type="button" className="btn-big flex-1" onClick={() => setConfirm(true)}>
                {s.type.name.slice(0, 8)}を開ける
              </button>
              <button type="button" className="btn-sub flex-1" disabled={s.gifted} onClick={() => setGift(true)}>
                {s.gifted ? "もらったギフトは贈れません" : "贈る"}
              </button>
            </div>
          )}
          <p className="fnote mt-2">開けると戻せません。開けたシールは、ギフトに使えなくなります（プレゼントはできます）。</p>
        </>
      )}

      {!!unread.data && (
        <Link href="/gifts" className="mt-5 flex items-center justify-between rounded-l bg-fill px-4 py-3.5 text-[13px] font-semibold">
          ギフトが{unread.data}件届いています<span className="text-ink-3">›</span>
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
    </div>
  );
}
