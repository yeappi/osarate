"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { Empty } from "@/components/ui";
import { markGiftsSeen, report } from "@/client/mutations";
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

  return (
    <div>
      <BagTabs active="gifts" sealed={sealed.data?.length} stock={storage.data?.length} />
      <div className="mb-3 grid grid-cols-2 rounded-m bg-fill p-1">
        {(
          [
            ["in", `届いた ${nIn}`],
            ["out", `贈った ${nOut}`],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`h-9 rounded-[8px] text-[13px] ${tab === k ? "bg-surface font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08)]" : "text-sub"}`}>
            {label}
          </button>
        ))}
      </div>
      {!rows.data ? (
        <Loading error={rows.error} />
      ) : list.length === 0 ? (
        tab === "in" ? (
          <Empty title="まだ届いていません" body="フォローした人の名刺から、ギフトを贈り合えます。">
            <Link href="/search" className="btn-sub">
              探す
            </Link>
          </Empty>
        ) : (
          <Empty title="まだ贈っていません" body="バッグの未開封のパックや、図鑑・SHOPから贈れます。">
            <Link href="/bag" className="btn-sub">
              バッグを見る
            </Link>
          </Empty>
        )
      ) : (
        <ul>
          {list.map((r) => {
            const received = r.to_user === uid;
            const other = received ? r.from : r.to;
            const isNew = received && (unseen.current?.has(r.id) ?? !r.seen_at);
            return (
              <li key={r.id} className="border-b border-line py-4">
                <div className="flex items-center gap-3">
                  <Link
                    href={`/u/${other.handle}`}
                    className="figure flex h-10 w-10 flex-none items-center justify-center rounded-full text-base text-white"
                    style={{ background: avatarColor(other.display_name) }}
                  >
                    {other.display_name.slice(0, 1)}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-sm font-semibold">
                      {isNew && <span className="mr-1.5 inline-block h-[7px] w-[7px] rounded-full bg-accent align-middle" aria-label="新しい" />}
                      {received ? `${other.display_name}から` : `${other.display_name}へ`}
                    </b>
                    <span className="text-xs text-ink-3">
                      {r.sticker.type.name}・{r.kind === "gift" ? "未開封のギフト" : "プレゼント"}・{new Date(r.created_at).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" })}
                    </span>
                  </div>
                  {r.kind === "gift" && received && <span className="text-xs text-mint">+{r.reward}pt</span>}
                </div>
                {r.message && <p className="ml-[52px] mt-2 rounded-[4px_12px_12px_12px] bg-fill px-3 py-2 text-[13px] leading-relaxed">{r.message}</p>}
                {received && (
                  <div className="ml-[52px] mt-2.5 flex flex-wrap items-center gap-2">
                    <Link href={`/stickers/storage?to=@${other.handle}`} className="btn-pill">
                      手持ちからお礼
                    </Link>
                    <Link href={`/u/${other.handle}/dex/main`} className="btn-pill">
                      図鑑から贈る
                    </Link>
                    <details className="ml-auto text-xs text-ink-3">
                      <summary className="cursor-pointer">通報</summary>
                      <ActionForm action={report} submitLabel="通報する" className="mt-1 flex flex-col gap-1">
                        <input type="hidden" name="target" value={r.from_user} />
                        <input type="hidden" name="transferId" value={r.id} />
                        <input name="reason" maxLength={300} placeholder="理由（任意）" className="input w-full" />
                      </ActionForm>
                    </details>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {tab === "in" && nIn > 0 && <p className="fnote mt-3">未開封のギフトは、バッグの「未開封」に入っています。</p>}
    </div>
  );
}
