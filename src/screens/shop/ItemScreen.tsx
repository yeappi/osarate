"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buyListing } from "@/client/mutations";
import { useListings, useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { Screen } from "@/shell/Screen";
import { ActionBar, BalanceLine, BookCover, Check, Confirm, Field, Loading, Note, Notice, Panel, Segmented, StickerArt, TransferFlow, bookColor, useAction, useToast } from "@/ui";
import { RecipientField, useRecipient } from "../gift/Recipient";
import { limitLabel, listingName, rarityName, soldOut, stockLeft } from "./listing";

/** SHOP の品物（画面案 S02・S02a・S02c・S02n・S02s）：自分用に買う／ギフトする */
export function ItemScreen({ id }: { id: number }) {
  const q = useListings("shop");
  const me = useMe();
  const router = useRouter();
  const toast = useToast();
  const buy = useAction(buyListing);
  const r = useRecipient();
  const [mode, setMode] = useState<"self" | "gift">(r.to ? "gift" : "self");
  const [openNow, setOpenNow] = useState(false);
  const [message, setMessage] = useState("");
  const [ask, setAsk] = useState(false);
  const l = q.data?.find((x) => x.id === id);
  const points = me.data?.wallet?.points ?? 0;

  if (!q.data) return <Screen title="" back="/shop"><Loading error={q.error} /></Screen>;
  if (!l) return <Screen title="見つかりません" back="/shop"><Notice>この品物は、もう並んでいません。</Notice></Screen>;
  const name = listingName(l);
  const short = points < l.price;
  const gift = mode === "gift" && !!l.sticker_type;
  const left = stockLeft(l);
  const sub = [l.sticker_type && rarityName(l.sticker_type.rarity), limitLabel(l)?.startsWith("のこり") ? null : limitLabel(l), left != null && `のこり ${left} / ${l.stock}`, l.per_user_limit && `1人 ${l.per_user_limit}枚まで`, l.book_type && `${l.book_type.page_count}ページ`]
    .filter(Boolean)
    .join("・");

  const done = async () => {
    setAsk(false);
    const res = await buy.run({ listingId: l.id, open: !gift && openNow, giftTo: gift ? r.to : null, message: gift ? message : null });
    if (res?.ok) {
      toast(res.message ?? "買いました");
      router.push(gift ? "/gifts" : "/bag");
    }
  };

  return (
    <Screen title={name} back="/shop">
      <Panel badge="限定">{l.sticker_type ? <StickerArt name={name} path={l.sticker_type.image_path} className="max-h-[170px] max-w-[70%]" /> : <BookCover color={bookColor(l.book_type?.theme, l.id)} className="w-[110px]" />}</Panel>
      <div className="mb-0.5 mt-3.5 flex items-baseline justify-between font-figure text-[22px] font-semibold">
        <span>{name}</span>
        <span className="tabular-nums">
          {formatNum(l.price)}
          <small className="ml-0.5 text-xs">pt</small>
        </span>
      </div>
      <p className="text-xs text-ink-3">{sub}</p>

      {soldOut(l) ? (
        <Notice className="mt-5">売り切れました。ほかの限定品を見てください。</Notice>
      ) : (
        <div className="pb-36">
          {l.sticker_type && (
            <Segmented
              className="mb-3.5 mt-[18px]"
              items={[
                { value: "self", label: "自分用に買う" },
                { value: "gift", label: "ギフトする" },
              ]}
              value={mode}
              onChange={setMode}
            />
          )}
          {gift ? (
            <>
              <RecipientField r={r} />
              {r.ok && <TransferFlow what={`${name} 1枚`} whatSub={`${formatNum(l.price)}pt で買って`} who={r.name!} whoSub="未開封のまま届く" />}
              <BalanceLine from={formatNum(points)} to={formatNum(points - l.price)} short={short} />
              <Field label="メッセージ（任意）" maxLength={100} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="お誕生日おめでとう！" />
              <Note className="mt-3">贈ったシールは未開封のまま、相手のバッグに届きます。相手にはポイントが還元されます（抽選）。</Note>
            </>
          ) : (
            <>
              <BalanceLine from={formatNum(points)} to={formatNum(points - l.price)} short={short} />
              {l.sticker_type && (
                <div className="mt-4">
                  <Check label="買ったらすぐ開ける" checked={openNow} onChange={(e) => setOpenNow(e.target.checked)} />
                </div>
              )}
            </>
          )}
          {buy.result && !buy.result.ok && <Notice kind="error" className="mt-4">{buy.result.message}</Notice>}
        </div>
      )}

      {!soldOut(l) && (
        <ActionBar note={short ? `残高 ${formatNum(points)}pt ・ 足りません` : undefined}>
          <button
            type="button"
            disabled={short || (gift && !r.ok) || buy.pending}
            onClick={() => setAsk(true)}
            className="flex h-[52px] w-full items-center justify-center rounded-l bg-primary text-[15px] font-semibold tracking-[0.06em] text-on-primary shadow-primary disabled:opacity-40 disabled:shadow-none"
          >
            {gift ? `${r.name || "相手"}に贈る` : "買う"}・{formatNum(l.price)}pt
          </button>
        </ActionBar>
      )}
      <Confirm
        open={ask}
        title={gift ? `${r.name}さんに${name}を贈りますか？` : `${name}を買いますか？`}
        body={`${formatNum(l.price)}pt を使います。取り消せません。`}
        okLabel={gift ? "贈る" : "買う"}
        busy={buy.pending}
        onOk={done}
        onCancel={() => setAsk(false)}
      />
    </Screen>
  );
}
