"use client";

import { useRef, useState } from "react";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Confirm, Empty, Notice, Seg, Sheet, useToast } from "@/components/ui";
import { buyListing } from "@/client/mutations";
import { useListings, useMe } from "@/client/queries";
import { RecipientFields } from "@/features/gift/RecipientFields";
import { formatNum } from "@/domain/format";
import type { Listing } from "@/domain/types";

// SHOP（画面案 S01・S02）：限定のシールとシール帳。押すと詳細のシートで「自分用に買う／ギフトする」
// 基本のシールは図鑑から買う（SPEC §9）

function limitLabel(l: Listing): string | null {
  if (l.ends_at) {
    const days = Math.ceil((Date.parse(l.ends_at) - Date.now()) / 86400000);
    if (days <= 14) return days <= 1 ? "きょうまで" : `あと ${days}日`;
  }
  if (l.stock != null) return `のこり ${Math.max(0, l.stock - l.sold_count)}`;
  return null;
}
const soldOut = (l: Listing) => l.stock != null && l.stock - l.sold_count <= 0;

function Thumb({ l, size }: { l: Listing; size: number }) {
  const st = l.sticker_type;
  if (st) return <StickerView name={st.name} imagePath={st.image_path} w={st.width} h={st.height} fixed={size} />;
  return (
    <div className="aspect-[3/4] rounded-[3px_6px_6px_3px] bg-[#d9c7a8] shadow-[inset_6px_0_0_rgba(0,0,0,0.07),0_6px_14px_rgba(43,39,34,0.12)]" style={{ width: size * 0.75 }} />
  );
}

export default function ShopPage() {
  const q = useListings("shop");
  const me = useMe();
  const toast = useToast();
  const [tab, setTab] = useState<"sticker" | "book">("sticker");
  const [sel, setSel] = useState<Listing | null>(null);
  const [mode, setMode] = useState<"self" | "gift">("self");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const [reqId, setReqId] = useState(() => crypto.randomUUID());

  if (!q.data) return <Loading error={q.error} />;
  const points = me.data?.wallet?.points ?? 0;
  const list = q.data.filter((l) => (tab === "sticker" ? !!l.sticker_type : !!l.book_type));
  const [feature, ...rest] = list;
  const name = (l: Listing) => l.sticker_type?.name ?? l.book_type?.name ?? "";

  const open = (l: Listing) => {
    setSel(l);
    setMode("self");
    setError(null);
  };
  const buy = async () => {
    if (!form.current || !sel) return;
    setBusy(true);
    setError(null);
    const fd = new FormData(form.current);
    fd.set("requestId", reqId);
    fd.set("listingId", String(sel.id));
    // 贈り先の欄（RecipientFields）は name="to"。SHOP の操作は giftTo で受け取る
    if (mode === "gift") fd.set("giftTo", String(fd.get("to") ?? ""));
    else fd.delete("giftTo");
    const r = await buyListing(fd);
    setBusy(false);
    setConfirm(false);
    if (r?.ok) {
      setReqId(crypto.randomUUID());
      toast(r.message ?? "買いました");
      setSel(null);
    } else setError(r?.message ?? "買えませんでした。通信をたしかめて、もう一度押してください。");
  };

  return (
    <div>
      <Seg
        items={[
          { value: "sticker", label: "限定のシール" },
          { value: "book", label: "シール帳" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {!feature ? (
        <Empty title="いま並んでいる限定品はありません" body="基本のシールは、図鑑からいつでも買えます。">
          <a href="/dex/main" className="btn-sub">
            図鑑で買う
          </a>
        </Empty>
      ) : (
        <>
          <button type="button" onClick={() => open(feature)} className="flex w-full items-center gap-4 rounded-l bg-tile p-4 text-left active:scale-[0.99]">
            <div className="grid h-[120px] w-[120px] flex-none place-items-center [filter:var(--t-sticker-shadow)]">
              <Thumb l={feature} size={112} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] text-ink-3">限定{limitLabel(feature) && `・${limitLabel(feature)}`}</span>
              <b className="figure mt-1 block text-xl leading-snug">{name(feature)}</b>
              {feature.stock != null && (
                <span className="text-xs text-ink-3">
                  のこり {Math.max(0, feature.stock - feature.sold_count)} / {feature.stock}
                </span>
              )}
              <div className="figure mt-2 text-lg">
                {formatNum(feature.price)}
                <small className="ml-0.5 text-xs">pt</small>
              </div>
            </div>
          </button>

          {rest.length > 0 && (
            <>
              <div className="mb-3 mt-6 flex items-baseline justify-between">
                <h2 className="figure text-[17px]">いま買える</h2>
                <span className="text-xs text-ink-3">{list.length}点</span>
              </div>
              <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
                {rest.map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => open(l)} className={`flex w-full flex-col gap-1 text-left ${soldOut(l) ? "opacity-50" : ""}`}>
                      <div className="relative grid aspect-square place-items-center rounded-m bg-tile">
                        <Thumb l={l} size={72} />
                        {(soldOut(l) || limitLabel(l)) && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-surface/90 px-1.5 py-0.5 text-[10px] text-sub">
                            {soldOut(l) ? "売り切れ" : limitLabel(l)}
                          </span>
                        )}
                      </div>
                      <b className="mt-1 truncate text-xs font-semibold">{name(l)}</b>
                      <span className="text-[11px] text-sub">{formatNum(l.price)}pt</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <Sheet open={!!sel} onClose={() => setSel(null)} tall>
        {sel && (
          <form ref={form} onSubmit={(e) => (e.preventDefault(), setConfirm(true))} className="flex flex-col">
            <div className="relative grid h-[200px] place-items-center rounded-l bg-tile [filter:var(--t-sticker-shadow)]">
              <Thumb l={sel} size={170} />
              <span className="absolute left-3 top-3 rounded-full bg-surface px-2 py-0.5 text-[11px] text-sub">限定</span>
            </div>
            <div className="mb-0.5 mt-3.5 flex items-baseline justify-between">
              <b className="figure text-[22px]">{name(sel)}</b>
              <span className="figure text-[22px]">
                {formatNum(sel.price)}
                <small className="ml-0.5 text-xs">pt</small>
              </span>
            </div>
            <p className="text-xs text-ink-3">
              {[
                limitLabel(sel),
                sel.stock != null && `のこり ${Math.max(0, sel.stock - sel.sold_count)} / ${sel.stock}`,
                sel.per_user_limit && `1人 ${sel.per_user_limit}つまで`,
                sel.book_type && `${sel.book_type.page_count}ページ`,
              ]
                .filter(Boolean)
                .join("・")}
            </p>

            {soldOut(sel) ? (
              <div className="mt-5">
                <Notice>売り切れました。ほかの限定品を見てください。</Notice>
              </div>
            ) : (
              <>
                {sel.sticker_type && (
                  <div className="my-4 grid grid-cols-2 rounded-m bg-fill p-1">
                    {(["self", "gift"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`h-9 rounded-[8px] text-[13px] ${mode === m ? "bg-surface font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08)]" : "text-sub"}`}
                      >
                        {m === "self" ? "自分用に買う" : "ギフトする"}
                      </button>
                    ))}
                  </div>
                )}
                {mode === "gift" && sel.sticker_type ? (
                  <div className="mb-3 flex flex-col gap-2">
                    <RecipientFields withMessage />
                    <p className="fnote">贈ったシールは未開封のまま、相手のバッグに届きます。相手にはポイントが還元されます（抽選）。</p>
                  </div>
                ) : (
                  sel.sticker_type && (
                    <label className="mb-3 flex items-center gap-2 text-[13px] text-sub">
                      <input type="checkbox" name="open" className="h-4 w-4" /> 買ったらすぐ開ける
                    </label>
                  )
                )}
                <div className={`mb-3 flex justify-between rounded-m px-3.5 py-2.5 text-[13px] ${points < sel.price ? "bg-accent-soft text-accent-ink" : "bg-fill text-sub"}`}>
                  <span>あなたの残高</span>
                  <b>
                    {formatNum(points)}pt → {points < sel.price ? "足りません" : `${formatNum(points - sel.price)}pt`}
                  </b>
                </div>
                {error && (
                  <div className="mb-3">
                    <Notice kind="error">{error}</Notice>
                  </div>
                )}
                <button type="submit" className="btn-big" disabled={points < sel.price}>
                  {mode === "gift" ? "贈る" : "買う"}・{formatNum(sel.price)}pt
                </button>
              </>
            )}
          </form>
        )}
      </Sheet>

      <Confirm
        open={confirm && !!sel}
        title={sel ? `${name(sel)}を${mode === "gift" ? "贈り" : "買い"}ますか？` : ""}
        body={sel ? `${formatNum(sel.price)}pt を使います。取り消せません。` : undefined}
        okLabel={mode === "gift" ? "贈る" : "買う"}
        busy={busy}
        onOk={buy}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
