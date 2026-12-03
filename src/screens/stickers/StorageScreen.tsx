"use client";

import { useState } from "react";
import { useBooks, useMe, useStickers, useStorage, useUnreadGifts } from "@/client/queries";
import { groupByType } from "@/domain/group";
import type { Sticker } from "@/domain/types";
import { Screen } from "@/shell/Screen";
import { Button, ButtonPair, Empty, Loading, Note, Notice, Sheet, StickerArt, Tile, TileGrid } from "@/ui";
import { useToParam } from "../gift/Recipient";
import { BagTabs } from "./BagTabs";

/** 保管（画面案 N05・N05e）：開けたシールのうち、シール帳に貼っていないもの。押すと詳細とプレゼント */
export function StorageScreen() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const storage = useStorage(uid);
  const sealed = useStickers(uid, "sealed");
  const unread = useUnreadGifts(uid);
  const books = useBooks(uid);
  const to = useToParam();
  const groups = groupByType(storage.data ?? []);
  const [sel, setSel] = useState<{ s: Sticker; count: number } | null>(null);
  const q = to ? `&to=${encodeURIComponent(to)}` : "";

  return (
    <Screen title="保管" back="/stickers">
      <BagTabs active="stock" sealed={sealed.data?.length} gifts={unread.data ?? undefined} stock={storage.data?.length} />
      {to && <Notice>{to} さんへのお礼：贈りたいシールを選んでください</Notice>}
      {!storage.data ? (
        <Loading error={storage.error} />
      ) : groups.length === 0 ? (
        <Empty title="保管は、まだ空です" body="パックを開けると、ここに入ります。" actions={[{ label: "バッグを見る", href: "/bag" }, { label: "SHOPで探す", href: "/shop" }]} />
      ) : (
        <>
          <Note className="-mt-1 mb-3">開けたシールのうち、シール帳に貼っていないもの。</Note>
          <TileGrid>
            {groups.map(({ first, count }) => (
              <Tile key={first.id} name={first.type.name} image={first.type.image_path} badge={count > 1 ? `×${count}` : undefined} selected={sel?.s.id === first.id} onClick={() => setSel({ s: first, count })} />
            ))}
          </TileGrid>
        </>
      )}

      <Sheet open={!!sel} onClose={() => setSel(null)}>
        {sel && (
          <div className="text-center">
            <StickerArt name={sel.s.type.name} path={sel.s.type.image_path} className="mx-auto h-[150px]" />
            <b className="mt-3 block font-figure text-[22px] font-semibold">{sel.s.type.name}</b>
            <p className="mt-1 text-xs text-ink-3">
              No.{String(sel.s.serial_no).padStart(4, "0")} ・ 魅力値 {sel.s.type.charm}
              {sel.count > 1 && ` ・ ${sel.count}枚`}
            </p>
            <ButtonPair className="mt-5">
              <Button kind="secondary" href={books.data?.[0] ? `/stickers/books/${books.data[0].id}?edit=1` : "/stickers"}>
                シール帳に貼る
              </Button>
              <Button href={`/give?id=${sel.s.id}&kind=present${q}`}>プレゼントする</Button>
            </ButtonPair>
          </div>
        )}
      </Sheet>
    </Screen>
  );
}
