"use client";

import Link from "next/link";
import { useState } from "react";
import { useMe, useStickers, useStorage, useUnreadGifts } from "@/client/queries";
import { groupByType } from "@/domain/group";
import type { Sticker } from "@/domain/types";
import { Screen } from "@/shell/Screen";
import { Button, ButtonPair, Empty, Icon, Loading, Pack, cx } from "@/ui";
import { BagTabs } from "./BagTabs";
import { OpenFlow } from "./OpenFlow";

/** バッグ（画面案 N02・N02e・O01〜O05）：未開封のパックを選んで、開ける か 贈る */
export function BagScreen() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const sealed = useStickers(uid, "sealed");
  const unread = useUnreadGifts(uid);
  const storage = useStorage(uid);
  const groups = groupByType(sealed.data ?? [], (x) => (x.gifted ? "g" : ""));
  const [selKey, setSelKey] = useState<string | null>(null);
  const [flow, setFlow] = useState<Sticker[] | null>(null);
  const sel = groups.find((g) => g.first.id === selKey) ?? groups[0];
  const s = sel?.first;
  const short = (n: string) => n.replace(/のパック$/, "").slice(0, 8);
  // 選んだパックから開けて、続けて残りも開けられる（画面案 O01〜O05）
  const startOpen = () => s && setFlow([s, ...(sealed.data ?? []).filter((x) => x.id !== s.id)]);

  return (
    <Screen title="バッグ" back="/stickers">
      <BagTabs active="sealed" sealed={sealed.data?.length} gifts={unread.data ?? undefined} stock={storage.data?.length} />
      {!sealed.data ? (
        <Loading error={sealed.error} />
      ) : groups.length === 0 ? (
        <Empty title="未開封のパックはありません" body="SHOPで買ったり、ギフトで届いたりすると、ここに入ります。" actions={[{ label: "SHOPで探す", href: "/shop" }, { label: "保管を見る", href: "/stickers/storage" }]} />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {groups.map(({ first, count }) => (
              <button key={first.id} type="button" onClick={() => setSelKey(first.id)} aria-pressed={first.id === s?.id} className="flex flex-col gap-2">
                <Pack typeId={first.type_id} name={short(first.type.name)} className={cx(first.id === s?.id && "shadow-[0_0_0_2px_var(--t-paper),0_0_0_3.5px_var(--t-ink)]")} />
                <b className="text-center text-xs font-semibold">
                  {first.type.name}
                  {count > 1 && <span className="ml-1 font-normal text-ink-3">×{count}</span>}
                </b>
                {first.gifted && <span className="-mt-1.5 text-center text-[10px] text-ink-3">もらったギフト</span>}
              </button>
            ))}
          </div>
          {s && (
            <ButtonPair className="mt-4">
              <Button onClick={startOpen}>{short(s.type.name)}を開ける</Button>
              {s.gifted ? (
                <Button kind="secondary" disabled>
                  もらったギフトは贈れません
                </Button>
              ) : (
                <Button kind="secondary" href={`/give?id=${s.id}&kind=gift`}>
                  {short(s.type.name)}を贈る
                </Button>
              )}
            </ButtonPair>
          )}
        </>
      )}

      {!!unread.data && (
        <Link href="/gifts" className="mt-[26px] flex items-center gap-2.5 rounded-l bg-fill px-4 py-3.5 text-[13px] font-semibold">
          <span className="flex-1">ギフトが{unread.data}件届いています</span>
          <Icon name="chev" size={16} className="text-ink-3" />
        </Link>
      )}

      {flow && <OpenFlow queue={flow} onClose={() => (setFlow(null), setSelKey(null))} />}
    </Screen>
  );
}
