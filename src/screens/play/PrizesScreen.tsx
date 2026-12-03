"use client";

import { useEffect, useRef, useState } from "react";
import { linkEmail } from "@/client/mutations";
import { useListings, useMailStatus, useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { cancelHold, exchange, finishHold, holdExchange } from "@/minigame/mutations";
import { Screen } from "@/shell/Screen";
import { Button, Confirm, Empty, Field, Loading, Note, Notice, Row, Sheet, StickerArt, UnderlineTabs, cx, useAction, useToast } from "@/ui";
import { rarityName } from "../shop/listing";

type Pick = { id: number; name: string; price: number };

/**
 * 景品交換所（画面案 Y03・Y03c・Y03m・Y03w）。コインで景品と交換する。
 * メールがまだの人は、確認メールを送ってから景品を取っておく（コインは先に引く）。確認が済んだら交換が終わる
 */
export function PrizesScreen() {
  const me = useMe();
  const prizes = useListings("prize");
  const mail = useMailStatus(!!me.data?.profile);
  const toast = useToast();
  const balls = me.data?.wallet?.balls ?? 0;
  const [kind, setKind] = useState<"sticker" | "book">("sticker");
  const [ask, setAsk] = useState<Pick | null>(null);
  const [mailFor, setMailFor] = useState<Pick | null>(null);
  const [cancelAsk, setCancelAsk] = useState(false);
  const doExchange = useAction(exchange);
  const hold = mail.data?.hold ?? null;
  const noMail = !!mail.data && !mail.data.has_email;

  // メールの確認が済んでいたら、取っておいた景品の交換を終える（確認メールのリンクから戻ってきたとき）
  const finishing = useRef(false);
  const finish = async (manual: boolean) => {
    if (finishing.current) return;
    finishing.current = true;
    const r = await finishHold();
    finishing.current = false;
    if (!r) return toast("通信できませんでした。もう一度押してください");
    if (r.status === "done") toast(`メールの登録と、${hold?.name ?? "景品"}の交換が終わりました`);
    else if (r.status === "refunded") toast(`交換できなかったので、${formatNum(r.price ?? 0)}コインを戻しました`);
    else if (r.status === "waiting" && manual) toast("まだ確認されていません。メールのボタンを押してください");
  };
  useEffect(() => {
    if (mail.data?.has_email && mail.data.hold) void finish(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mail.data?.has_email, mail.data?.hold?.listing_id]);

  const list = (prizes.data ?? []).filter((p) => (kind === "sticker" ? !!p.sticker_type : !!p.book_type));
  const press = (p: Pick) => {
    if (balls < p.price) return toast(`コインが ${formatNum(p.price - balls)} 足りません`);
    if (hold && noMail) return toast("取っておいている景品の確認が終わってから交換できます");
    if (noMail) setMailFor(p);
    else setAsk(p);
  };

  return (
    <Screen title="景品交換所" back="/play" balance="coin">
      {hold && (
        <Notice>
          {hold.name}の交換は、確認待ちです。{mail.data?.pending_email ? <b>{mail.data.pending_email}</b> : "登録したメール"} に届いたメールのボタンを押すと、交換が終わります。
          <span className="mt-1 flex flex-wrap gap-x-3">
            <button type="button" onClick={() => void finish(true)}>
              押したので交換を終える
            </button>
            <button type="button" onClick={() => setMailFor({ id: hold.listing_id, name: hold.name, price: 0 })}>
              もう一度送る
            </button>
            <button type="button" onClick={() => setCancelAsk(true)}>
              やめてコインを戻す
            </button>
          </span>
        </Notice>
      )}
      <UnderlineTabs
        items={[
          { value: "sticker", label: "シール" },
          { value: "book", label: "シール帳" },
        ]}
        value={kind}
        onChange={setKind}
      />
      {!prizes.data ? (
        <Loading error={prizes.error} />
      ) : list.length === 0 ? (
        <Empty title="いま交換できる景品はありません" />
      ) : (
        list.map((p) => {
          const name = p.sticker_type?.name ?? p.book_type?.name ?? "景品";
          const held = hold?.listing_id === p.id;
          const sub = [p.per_user_limit === 1 ? "1回だけ" : p.per_user_limit ? `1人${p.per_user_limit}回` : null, p.sticker_type ? rarityName(p.sticker_type.rarity) : "シール帳"].filter(Boolean).join("・");
          return (
            <Row
              key={p.id}
              lead={<span className="flex h-14 w-14 flex-none items-center justify-center rounded-m bg-tile p-2">{p.sticker_type ? <StickerArt thumb name={name} path={p.sticker_type.image_path} /> : <span className="text-[10px] text-ink-3">シール帳</span>}</span>}
              title={name}
              sub={sub}
              trail={
                <Button kind="secondary" size="sm" disabled={held} className={cx(held && "opacity-40")} onClick={() => press({ id: p.id, name, price: p.price })}>
                  {held ? "確認待ち" : `${formatNum(p.price)}コイン`}
                </Button>
              }
            />
          );
        })
      )}
      {noMail && !hold && <Note className="mt-3.5">景品と交換するときに、メールを登録します（勝った分を守るため）。クエスト「遊び場で景品と交換する」（+700pt）もそこで達成です。</Note>}

      <Confirm
        open={!!ask}
        title={ask ? `${ask.name}と交換しますか？` : ""}
        body={ask ? `${formatNum(ask.price)}コインを使います。交換した景品はバッグに入ります。` : undefined}
        okLabel="交換する"
        busy={doExchange.pending}
        onCancel={() => setAsk(null)}
        onOk={async () => {
          const r = await doExchange.run({ listingId: ask!.id });
          setAsk(null);
          toast(r?.message ?? "");
        }}
      />
      <MailSheet pick={mailFor} onClose={() => setMailFor(null)} />
      <Confirm
        open={cancelAsk}
        title="取り置きをやめますか"
        body={hold ? `${formatNum(hold.price)}コインを戻します。景品はまた交換できます。` : undefined}
        okLabel="やめて戻す"
        onCancel={() => setCancelAsk(false)}
        onOk={async () => {
          setCancelAsk(false);
          toast((await cancelHold()) ? "取り置きをやめて、コインを戻しました" : "やめられませんでした。もう一度押してください");
        }}
      />
    </Screen>
  );
}

/** 交換の前にメールを登録する（画面案 Y03m）。price=0 は「もう一度送る」 */
function MailSheet({ pick, onClose }: { pick: Pick | null; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const act = useAction(pick && pick.price > 0 ? holdExchange : linkEmail);
  const toast = useToast();
  return (
    <Sheet open={!!pick} onClose={onClose} title="交換の前に">
      {pick && (
        <>
          <b className="block font-figure text-lg font-semibold leading-snug">
            勝った分を守るため、
            <br />
            メールを登録してください
          </b>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
            {pick.price > 0 && `${pick.name}（${formatNum(pick.price)}コイン）と交換します。`}確認メールのボタンを押すと、交換が終わります。
          </p>
          <Field label="メールアドレス" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {act.result && !act.result.ok && <Notice kind="error" className="mt-3">{act.result.message}</Notice>}
          <Button
            size="lg"
            className="mt-5"
            disabled={act.pending || !email}
            onClick={async () => {
              const r = await act.run({ email, listingId: pick.id });
              if (r?.ok) {
                toast("確認メールを送りました");
                onClose();
              }
            }}
          >
            確認メールを送る
          </Button>
          <Note>コインは確認が終わるまで取っておきます。メールは、パスワードの再設定にも使えます。</Note>
          <Button kind="secondary" className="mt-2 w-full" onClick={onClose}>
            あとで
          </Button>
        </>
      )}
    </Sheet>
  );
}
