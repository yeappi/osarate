"use client";

import { useEffect, useRef, useState } from "react";
import { markGiftsSeen } from "@/client/mutations";
import { useMe, useStickers, useStorage, useTransfers } from "@/client/queries";
import { Screen } from "@/shell/Screen";
import { Avatar, Button, Empty, Loading, Note, Row, SectionHead, TextTabs } from "@/ui";
import { BagTabs } from "./BagTabs";

const ago = (s: string) => {
  const h = Math.floor((Date.now() - Date.parse(s)) / 3600000);
  return h < 1 ? "さっき" : h < 24 ? `${h}時間前` : h < 48 ? "昨日" : new Date(s).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });
};

/** ギフト（画面案 N08・N08n・G01）：届いたもの・贈ったもの */
export function GiftsScreen() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const rows = useTransfers(uid);
  const sealed = useStickers(uid, "sealed");
  const storage = useStorage(uid);
  const [tab, setTab] = useState<"in" | "out">("in");
  const unseen = useRef<Set<number> | null>(null);
  useEffect(() => {
    if (!rows.data || !uid || unseen.current) return;
    const ids = new Set(rows.data.filter((r) => r.to_user === uid && !r.seen_at).map((r) => r.id));
    unseen.current = ids;
    if (ids.size > 0) void markGiftsSeen();
  }, [rows.data, uid]);

  const all = rows.data ?? [];
  const nIn = all.filter((r) => r.to_user === uid).length;
  const list = all.filter((r) => (tab === "in" ? r.to_user === uid : r.from_user === uid));

  return (
    <Screen title="バッグ" back="/stickers">
      <BagTabs active="gifts" sealed={sealed.data?.length} stock={storage.data?.length} />
      <SectionHead
        title={tab === "in" ? "届いたギフト" : "贈ったギフト"}
        className="mt-1.5"
        aside={
          <TextTabs
            items={[
              { value: "in", label: `届いた ${nIn}` },
              { value: "out", label: `贈った ${all.length - nIn}` },
            ]}
            value={tab}
            onChange={setTab}
          />
        }
      />
      {!rows.data ? (
        <Loading error={rows.error} />
      ) : list.length === 0 ? (
        tab === "in" ? (
          <Empty title="まだ届いていません" body="フォローした人の名刺から、ギフトを贈り合えます。" actions={[{ label: "探す", href: "/search" }]} />
        ) : (
          <Empty title="まだ贈っていません" body="バッグの未開封のパックや、図鑑・SHOPから贈れます。" actions={[{ label: "バッグを見る", href: "/bag" }]} />
        )
      ) : (
        list.map((r) => {
          const received = r.to_user === uid;
          const other = received ? r.from : r.to;
          const isNew = received && (unseen.current?.has(r.id) ?? !r.seen_at);
          return (
            <Row
              key={r.id}
              lead={<Avatar name={other.display_name} />}
              title={
                <>
                  {received ? `${other.display_name}から` : `${other.display_name}へ`} {r.sticker.type.name}
                  {isNew && <i className="ml-1.5 inline-block h-[7px] w-[7px] rounded-full bg-accent align-middle" aria-label="新しい" />}
                </>
              }
              sub={`${r.message ? `「${r.message}」・` : ""}${ago(r.created_at)}`}
              trail={
                received ? (
                  <Button size="sm" kind={isNew ? "primary" : "secondary"} href={`/stickers/storage?to=@${other.handle}`}>
                    お礼する
                  </Button>
                ) : undefined
              }
            />
          );
        })
      )}
      {tab === "in" && nIn > 0 && <Note className="mt-3">未開封のギフトは、バッグの「未開封」に入っています。</Note>}
    </Screen>
  );
}
