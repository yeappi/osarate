"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { sendGift, sendPresent } from "@/client/mutations";
import { useMe, useStickers } from "@/client/queries";
import { Screen } from "@/shell/Screen";
import { ActionBar, Confirm, Loading, Note, Notice, Panel, StickerArt, TextArea, TransferFlow, useAction, useToast } from "@/ui";
import { RecipientField, useRecipient } from "./Recipient";

/**
 * 贈る（画面案 G02 プレゼント・G04 未開封のギフト）
 * - gift：未開封のパックを、そのまま相手のバッグへ。相手にポイントが還元される
 * - present：開けたシールを譲る。ポイントの還元はない
 */
export function GiveScreen({ id }: { id: string }) {
  const kind = useSearchParams().get("kind") === "present" ? "present" : "gift";
  const me = useMe();
  const list = useStickers(me.data?.userId ?? null, kind === "gift" ? "sealed" : "opened");
  const r = useRecipient();
  const [message, setMessage] = useState("");
  const [ask, setAsk] = useState(false);
  const act = useAction(kind === "gift" ? sendGift : sendPresent);
  const toast = useToast();
  const router = useRouter();
  const s = list.data?.find((x) => x.id === id);
  const title = kind === "gift" ? "ギフトする" : "プレゼントする";
  const back = kind === "gift" ? "/bag" : "/stickers/storage";

  if (!list.data) return <Screen title={title} back={back}><Loading error={list.error} /></Screen>;
  if (!s) return <Screen title={title} back={back}><Notice>このシールは、もう手元にありません。</Notice></Screen>;
  const same = list.data.filter((x) => x.type_id === s.type_id).length;

  return (
    <Screen title={title} back={back}>
      <Panel>
        <StickerArt name={s.type.name} path={s.type.image_path} className="max-h-[150px]" />
      </Panel>
      <div className="mt-3.5 flex items-baseline justify-between">
        <b className="font-figure text-[22px] font-semibold">{s.type.name}</b>
        <span className="text-xs text-ink-3">
          No.{String(s.serial_no).padStart(4, "0")}・{kind === "gift" ? "未開封" : "開封済み"}
        </span>
      </div>
      <div className="pb-36">
        <RecipientField r={r} />
        {r.ok && (
          <TransferFlow what={`${s.type.name} 1枚`} whatSub={kind === "gift" ? "バッグから" : "自分の保管から"} who={r.name!} whoSub={kind === "gift" ? "未開封のまま届く" : "開封済みで届く"} />
        )}
        <div className="mt-2 flex justify-between text-xs text-ink-2">
          <span>あなたの「{s.type.name}」</span>
          <b className="font-semibold text-ink tabular-nums">
            {same}枚 → {same - 1}枚
          </b>
        </div>
        {kind === "gift" && <TextArea label="メッセージ（任意）" maxLength={100} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="この前のお礼！" />}
        <Note className="mt-3">
          {kind === "gift" ? "未開封のまま相手のバッグに届きます。相手にはポイントが還元されます（抽選）。贈ったら戻せません。" : "プレゼントは開封済みのシールを譲ります。ポイントの還元はありません。"}
        </Note>
        {act.result && !act.result.ok && <Notice kind="error" className="mt-3">{act.result.message}</Notice>}
      </div>
      <ActionBar note="無料">
        <button
          type="button"
          disabled={!r.ok || act.pending}
          onClick={() => setAsk(true)}
          className="flex h-[52px] w-full items-center justify-center rounded-l bg-primary text-[15px] font-semibold tracking-[0.06em] text-on-primary shadow-primary disabled:opacity-40 disabled:shadow-none"
        >
          {r.ok ? `${r.name}に${title}` : "贈る相手を入れてください"}
        </button>
      </ActionBar>
      <Confirm
        open={ask}
        title={`${r.name}さんに${s.type.name}を贈りますか？`}
        body="贈ったら戻せません。"
        okLabel="贈る"
        busy={act.pending}
        onCancel={() => setAsk(false)}
        onOk={async () => {
          const res = await act.run({ stickerId: s.id, to: r.to, message: kind === "gift" ? message : null });
          setAsk(false);
          if (res?.ok) {
            toast(res.message ?? "贈りました");
            router.push("/gifts");
          }
        }}
      />
    </Screen>
  );
}
