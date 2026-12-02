"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { StickerView } from "@/components/StickerView";
import { Chips, Sheet } from "@/components/ui";
import { buySticker } from "@/client/mutations";
import { formatNum, rarityLabel } from "@/domain/format";
import type { DexEntry } from "@/domain/types";

type Props =
  | { entries: DexEntry[]; mode: "self" }
  | { entries: DexEntry[]; mode: "gift"; giftToHandle: string }
  | { entries: DexEntry[]; mode: "view" };

/** 収集率（画面案 D01 .progress）：大きい％、細い棒、○ / ○ 種 */
export function DexProgress({ owned, total }: { owned: number; total: number }) {
  const pct = total ? Math.round((owned / total) * 100) : 0;
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="figure text-[28px] leading-none">
        {pct}
        <small className="text-sm">%</small>
      </span>
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-fill">
        <i className="block h-full rounded-full bg-ink transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-ink-3">
        {owned} / {total} 種
      </span>
    </div>
  );
}

const CATEGORIES: { key: string; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "theme", label: "テーマ" },
  { key: "base", label: "基礎" },
  { key: "legend", label: "高額" },
  { key: "starter", label: "はじまり" },
  { key: "other", label: "その他" },
];

/** 図鑑のマス（画面案 D01・D04・D05）。押すと詳細シート。self=自分用に買う、gift=相手へ贈る、view=見るだけ */
export function DexGrid(props: Props) {
  const [cat, setCat] = useState("all");
  const [sel, setSel] = useState<DexEntry | null>(null);
  if (props.entries.length === 0) return <p className="py-10 text-center text-sm text-sub">まだシールがありません</p>;

  const cats = CATEGORIES.filter((c) => c.key === "all" || props.entries.some((e) => e.category === c.key));
  const entries = cat === "all" ? props.entries : props.entries.filter((e) => e.category === cat);

  return (
    <>
      {cats.length > 2 && (
        <div className="mb-4">
          <Chips items={cats.map((c) => ({ value: c.key, label: c.label }))} value={cat} onChange={setCat} />
        </div>
      )}
      <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
        {entries.map((e) => (
          <li key={e.type_id}>
            <button type="button" onClick={() => setSel(e)} className="flex w-full flex-col gap-1 text-left">
              <div className="relative grid aspect-square place-items-center rounded-m bg-tile">
                <StickerView name={e.name} imagePath={e.image_path} w={e.width} h={e.height} fixed={76} gray={!e.owned} />
                {!e.owned && e.dex_purchasable && <span className="absolute left-1.5 top-1.5 rounded-full bg-surface/90 px-1.5 py-0.5 text-[10px] text-sub">購入可</span>}
              </div>
              <b className={`mt-1 truncate text-xs font-semibold ${e.owned ? "" : "text-ink-3"}`}>{e.name}</b>
              {!e.owned && e.dex_purchasable && <span className="text-[11px] text-sub">{formatNum(e.price)}pt</span>}
            </button>
          </li>
        ))}
      </ul>

      <Sheet open={!!sel} onClose={() => setSel(null)}>
        {sel && (
          <div className="flex flex-col items-center pb-1 text-center">
            <div className="grid h-[180px] w-full place-items-center rounded-l bg-tile [filter:var(--t-sticker-shadow)]">
              <StickerView name={sel.name} imagePath={sel.image_path} w={sel.width} h={sel.height} fixed={150} gray={!sel.owned && props.mode !== "gift"} />
            </div>
            <b className="figure mt-3.5 text-[22px]">{sel.name}</b>
            <p className="mt-1 text-xs text-ink-3">
              {rarityLabel(sel.rarity)}・魅力値 {formatNum(sel.charm)}
              {sel.series && `・${sel.series}`}・{sel.owned ? "持っている" : "まだ持っていない"}
            </p>
            {!sel.dex_purchasable ? (
              <p className="mt-5 w-full rounded-l bg-fill px-4 py-3.5 text-[13px] text-sub">図鑑では買えないシールです（SHOP・ギフト・遊び場などで手に入ります）。</p>
            ) : props.mode === "self" ? (
              <ActionForm action={buySticker} className="mt-5 flex w-full flex-col gap-3 text-left">
                <input type="hidden" name="typeId" value={sel.type_id} />
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-[13px] text-sub">
                    枚数
                    <input name="qty" type="number" min={1} max={10} defaultValue={1} className="h-10 w-16 rounded-m bg-fill px-3 text-center text-[15px] text-ink outline-none" />
                  </label>
                  <label className="ml-auto flex items-center gap-2 text-[13px] text-sub">
                    <input type="checkbox" name="open" className="h-4 w-4" /> すぐ開ける
                  </label>
                </div>
                <button className="btn-big">買う・1枚 {formatNum(sel.price)}pt</button>
              </ActionForm>
            ) : props.mode === "gift" ? (
              <ActionForm action={buySticker} className="mt-5 flex w-full flex-col gap-3 text-left">
                <input type="hidden" name="typeId" value={sel.type_id} />
                <input type="hidden" name="giftTo" value={props.giftToHandle} />
                <input name="message" maxLength={100} placeholder="メッセージ（任意）" className="h-11 rounded-m bg-fill px-3.5 text-[15px] outline-none" />
                <button className="btn-big">{props.giftToHandle} に贈る・{formatNum(sel.price)}pt</button>
                <p className="fnote">未開封のまま相手のバッグに届きます。贈ったら戻せません。</p>
              </ActionForm>
            ) : null}
          </div>
        )}
      </Sheet>
    </>
  );
}
