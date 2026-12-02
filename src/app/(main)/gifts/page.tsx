"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/Loading";
import { markGiftsSeen } from "@/client/mutations";
import { useMe, useStickers, useStorage, useTransfers } from "@/client/queries";
import { avatarColor } from "@/features/shell/icons";
import { BagTabs } from "@/features/stickers/parts";

// ギフト（画面案 N08・G01）：届いた／贈った。届いたものにはお礼の返し方を添える
export default function GiftsPage() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const rows = useTransfers(uid);
  const sealed = useStickers(uid, "sealed");
  const storage = useStorage(uid);
  const [tab, setTab] = useState<"in" | "out">("in");

  // 開いた時点の未読を覚えておき（新しい印のため）、既読にする
  const unseen = useRef<Set<number> | null>(null);
  useEffect(() => {
    if (!rows.data || !uid || unseen.current) return;
    unseen.current = new Set(rows.data.filter((r) => r.to_user === uid && !r.seen_at).map((r) => r.id));
    if (unseen.current.size > 0) void markGiftsSeen();
  }, [rows.data, uid]);

  const list = (rows.data ?? []).filter((r) => (tab === "in" ? r.to_user === uid : r.from_user === uid));
  const nIn = (rows.data ?? []).filter((r) => r.to_user === uid).length;
  const nOut = (rows.data ?? []).length - nIn;

  const ago = (s: string) => {
    const h = Math.floor((Date.now() - Date.parse(s)) / 3600000);
    return h < 1 ? "さっき" : h < 24 ? `${h}時間前` : h < 48 ? "昨日" : new Date(s).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });
  };

  return (
    <>
      <BagTabs active="gifts" sealed={sealed.data?.length} stock={storage.data?.length} />
      <section style={{ marginTop: 6 }}>
        <div className="sec-h">
          <h2>{tab === "in" ? "届いたギフト" : "贈ったギフト"}</h2>
          <span style={{ display: "flex", gap: 10 }}>
            <button type="button" className={tab === "in" ? "on" : undefined} onClick={() => setTab("in")}>
              届いた {nIn}
            </button>
            <button type="button" className={tab === "out" ? "on" : undefined} onClick={() => setTab("out")}>
              贈った {nOut}
            </button>
          </span>
        </div>
        {!rows.data ? (
          <Loading error={rows.error} />
        ) : list.length === 0 ? (
          <div className="empty-c">
            <b>{tab === "in" ? "まだ届いていません" : "まだ贈っていません"}</b>
            <p>{tab === "in" ? "フォローした人の名刺から、ギフトを贈り合えます。" : "バッグの未開封のパックや、図鑑・SHOPから贈れます。"}</p>
            <Link className="btn-ink" href={tab === "in" ? "/search" : "/bag"}>
              {tab === "in" ? "探す" : "バッグを見る"}
            </Link>
          </div>
        ) : (
          list.map((r) => {
            const received = r.to_user === uid;
            const other = received ? r.from : r.to;
            const isNew = received && (unseen.current?.has(r.id) ?? !r.seen_at);
            return (
              <div key={r.id}>
                <div className="gift">
                  <Link className="av" href={`/u/${other.handle}`} style={{ background: avatarColor(other.display_name) }}>
                    {other.display_name.slice(0, 1)}
                  </Link>
                  <div className="t">
                    <b>
                      {received ? `${other.display_name}から` : `${other.display_name}へ`} {r.sticker.type.name}
                      {isNew && <i style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "var(--accent)", marginLeft: 6, verticalAlign: "middle" }} aria-label="新しい" />}
                    </b>
                    <span>
                      {r.message ? `「${r.message}」・` : ""}
                      {ago(r.created_at)}
                    </span>
                  </div>
                  {received && (
                    <Link className={isNew ? "btn-ink" : "btn-line"} href={`/stickers/storage?to=@${other.handle}`}>
                      お礼する
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
      {tab === "in" && nIn > 0 && (
        <p className="fnote" style={{ marginTop: 12 }}>
          未開封のギフトは、バッグの「未開封」に入っています。
        </p>
      )}
    </>
  );
}
