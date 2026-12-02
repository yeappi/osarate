"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Empty, Sheet } from "@/components/ui";
import { sendPresent } from "@/client/mutations";
import { useMe, useStickers, useStorage, useUnreadGifts } from "@/client/queries";
import { RecipientFields, useToParam } from "@/features/gift/RecipientFields";
import { BagTabs } from "@/features/stickers/parts";
import { groupByType } from "@/domain/group";
import type { Sticker } from "@/domain/types";

// 保管（画面案 N05）：開けたシールのうち、シール帳に貼っていないもの。押すと詳細とプレゼント
export default function StoragePage() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const storage = useStorage(uid);
  const sealed = useStickers(uid, "sealed");
  const unread = useUnreadGifts(uid);
  const toParam = useToParam();
  const groups = groupByType(storage.data ?? []);
  const [sel, setSel] = useState<{ s: Sticker; count: number } | null>(null);
  const [present, setPresent] = useState(false);

  return (
    <div>
      <BagTabs active="stock" sealed={sealed.data?.length} gifts={unread.data ?? undefined} stock={storage.data?.length} />
      {toParam && <p className="mb-3 rounded-l bg-fill px-3.5 py-2.5 text-xs text-sub">{toParam} さんへのお礼：贈りたいシールを選んでください</p>}
      {!storage.data ? (
        <Loading error={storage.error} />
      ) : groups.length === 0 ? (
        <Empty title="保管は、まだ空です" body="パックを開けると、ここに入ります。">
          <Link href="/bag" className="btn-sub">
            バッグを見る
          </Link>
          <Link href="/shop" className="btn-sub">
            SHOPで探す
          </Link>
        </Empty>
      ) : (
        <>
          <p className="fnote -mt-1 mb-3">開けたシールのうち、シール帳に貼っていないもの。</p>
          <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
            {groups.map(({ first, count }) => (
              <li key={first.id}>
                <button type="button" onClick={() => setSel({ s: first, count })} className="flex w-full flex-col gap-1.5 text-left">
                  <div className="relative grid aspect-square place-items-center rounded-m bg-tile">
                    <StickerView name={first.type.name} imagePath={first.type.image_path} w={first.type.width} h={first.type.height} fixed={78} />
                    {count > 1 && <span className="absolute bottom-1.5 right-2 font-num text-[11px] text-ink-3">×{count}</span>}
                  </div>
                  <b className="truncate text-xs font-semibold">{first.type.name}</b>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet open={!!sel && !present} onClose={() => setSel(null)}>
        {sel && (
          <div className="flex flex-col items-center pb-2 text-center">
            <StickerView name={sel.s.type.name} imagePath={sel.s.type.image_path} w={sel.s.type.width} h={sel.s.type.height} fixed={150} />
            <b className="figure mt-3 text-[22px]">{sel.s.type.name}</b>
            <p className="mt-1 text-xs text-ink-3">
              No.{String(sel.s.serial_no).padStart(4, "0")} ・ 魅力値 {sel.s.type.charm}
              {sel.count > 1 && ` ・ ${sel.count}枚`}
            </p>
            <div className="mt-5 flex w-full gap-2.5">
              <Link href="/stickers" className="btn-sub flex-1">
                シール帳に貼る
              </Link>
              <button type="button" className="btn-big flex-1" onClick={() => setPresent(true)}>
                プレゼントする
              </button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={present && !!sel} onClose={() => (setPresent(false), setSel(null))} title={`${sel?.s.type.name ?? ""}をプレゼント`}>
        {sel && (
          <ActionForm action={sendPresent} className="flex flex-col gap-3" onDone={(r) => r?.ok && setTimeout(() => (setPresent(false), setSel(null)), 1200)}>
            <input type="hidden" name="stickerId" value={sel.s.id} />
            <RecipientFields />
            <button type="submit" className="btn-big">
              1枚プレゼントする
            </button>
            <p className="fnote">開けたシールを1枚贈ります。贈ったシールは戻せません。</p>
          </ActionForm>
        )}
      </Sheet>
    </div>
  );
}
