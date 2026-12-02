"use client";

import { useState } from "react";
import { buySticker } from "@/client/mutations";
import { useDex, useMe } from "@/client/queries";
import { DEXES } from "@/config/app";
import { formatNum, rarityLabel } from "@/domain/format";
import type { DexEntry, PublicProfile } from "@/domain/types";
import { Screen } from "@/shell/Screen";
import { Button, Chips, Field, Check, Loading, Notice, Panel, Progress, Sheet, StickerArt, Tile, TileGrid, UnderlineTabs, useAction, useToast } from "@/ui";

const CATEGORIES = [
  { key: "all", label: "すべて" },
  { key: "theme", label: "テーマ" },
  { key: "base", label: "基礎" },
  { key: "legend", label: "高額" },
  { key: "starter", label: "はじまり" },
  { key: "other", label: "その他" },
];

/**
 * 図鑑（画面案 D01・D01e・D02・D04〜D06）。マスを押すと詳細。
 * 自分の図鑑：持っていないものを買える。他人の図鑑：その人へ贈れる（ログインしていなければ見るだけ）
 */
export function DexScreen({ slug, owner }: { slug: string; owner?: PublicProfile }) {
  const me = useMe();
  const self = !owner;
  const uid = owner?.user_id ?? me.data?.userId ?? null;
  const entries = useDex(uid, slug);
  const dex = DEXES.find((d) => d.slug === slug);
  const [cat, setCat] = useState("all");
  const [sel, setSel] = useState<DexEntry | null>(null);
  const base = owner ? `/u/${owner.handle}/dex` : "/dex";
  const all = entries.data ?? [];
  const cats = CATEGORIES.filter((c) => c.key === "all" || all.some((e) => e.category === c.key));
  const shown = cat === "all" ? all : all.filter((e) => e.category === cat);

  return (
    <Screen title={owner ? `${owner.display_name}の${dex?.name ?? ""}図鑑` : `${dex?.name ?? ""}図鑑`} back={owner ? `/u/${owner.handle}` : "/stickers"}>
      <UnderlineTabs label="図鑑の切り替え" value={slug} items={DEXES.map((d) => ({ value: d.slug, label: d.name, href: `${base}/${d.slug}` }))} />
      {owner && <p className="-mt-1.5 mb-3 text-[13px] text-ink-2">持っていないシールを選ぶと、{owner.display_name}さんに贈れます。</p>}
      {!entries.data ? (
        <Loading error={entries.error} />
      ) : all.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink-2">まだシールがありません</p>
      ) : (
        <>
          <Progress owned={all.filter((e) => e.owned).length} total={all.length} />
          {cats.length > 2 && <Chips className="mb-3.5" items={cats.map((c) => ({ value: c.key, label: c.label }))} value={cat} onChange={setCat} />}
          <TileGrid>
            {shown.map((e) => (
              <Tile
                key={e.type_id}
                name={e.name}
                image={e.image_path}
                off={!e.owned}
                badge={!e.owned && e.dex_purchasable ? "購入可" : undefined}
                badgeSolid
                sub={!e.owned ? (e.dex_purchasable ? `${formatNum(e.price)}pt` : <span className="font-text text-[11px] text-ink-3">SHOP・遊び場</span>) : undefined}
                onClick={() => setSel(e)}
              />
            ))}
          </TileGrid>
        </>
      )}
      <Detail entry={sel} onClose={() => setSel(null)} mode={self ? "self" : me.data?.userId ? "gift" : "view"} giftTo={owner?.handle} />
    </Screen>
  );
}

/** マスの詳細（画面案 D04 持っている・D05 買える・D06 景品だけ） */
function Detail({ entry: e, onClose, mode, giftTo }: { entry: DexEntry | null; onClose: () => void; mode: "self" | "gift" | "view"; giftTo?: string }) {
  const buy = useAction(buySticker);
  const toast = useToast();
  const [qty, setQty] = useState("1");
  const [openNow, setOpenNow] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <Sheet open={!!e} onClose={onClose}>
      {e && (
        <>
          <Panel>
            <StickerArt name={e.name} path={e.image_path} gray={!e.owned && mode !== "gift"} className="max-h-[150px]" />
          </Panel>
          <b className="mt-3.5 block text-center font-figure text-[22px] font-semibold">{e.name}</b>
          <p className="mt-1 text-center text-xs text-ink-3">
            {rarityLabel(e.rarity)}・魅力値 {formatNum(e.charm)}
            {e.series && `・${e.series}`}・{e.owned ? "持っている" : "まだ持っていない"}
          </p>
          {!e.dex_purchasable ? (
            <Notice className="mt-5">図鑑では買えないシールです（SHOP・ギフト・遊び場などで手に入ります）。</Notice>
          ) : mode === "self" ? (
            <div className="mt-4">
              <div className="flex items-end gap-4">
                <Field label="枚数" type="number" min={1} max={10} value={qty} onChange={(ev) => setQty(ev.target.value)} className="w-24" />
                <div className="pb-3.5">
                  <Check label="すぐ開ける" checked={openNow} onChange={(ev) => setOpenNow(ev.target.checked)} />
                </div>
              </div>
              <Button
                size="lg"
                className="mt-5"
                disabled={buy.pending}
                onClick={async () => {
                  const r = await buy.run({ typeId: e.type_id, qty, open: openNow });
                  toast(r?.message ?? "");
                  if (r?.ok) onClose();
                }}
              >
                買う・1枚 {formatNum(e.price)}pt
              </Button>
            </div>
          ) : mode === "gift" ? (
            <div className="mt-2">
              <Field label="メッセージ（任意）" maxLength={100} value={message} onChange={(ev) => setMessage(ev.target.value)} />
              <Button
                size="lg"
                className="mt-5"
                disabled={buy.pending}
                onClick={async () => {
                  const r = await buy.run({ typeId: e.type_id, giftTo: giftTo ?? "", message });
                  toast(r?.message ?? "");
                  if (r?.ok) onClose();
                }}
              >
                @{giftTo} に贈る・{formatNum(e.price)}pt
              </Button>
              <p className="mt-1.5 text-[11px] text-ink-3">未開封のまま相手のバッグに届きます。贈ったら戻せません。</p>
            </div>
          ) : null}
          {buy.result && !buy.result.ok && <Notice kind="error" className="mt-3">{buy.result.message}</Notice>}
        </>
      )}
    </Sheet>
  );
}
