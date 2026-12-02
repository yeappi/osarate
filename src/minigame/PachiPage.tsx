"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { Confirm, Sheet, useToast } from "@/components/ui";
import { linkEmail } from "@/client/mutations";
import { useListings, useMailStatus, useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { Art, SegTabs } from "@/features/stickers/parts";
import { CatsPanel, ScratchPanel, useUnits } from "./GamesPanels";
import { PondPanel } from "./PondPanel";
import { cancelHold, cashout, exchange, finishHold, firstCoins, holdExchange, lend, play, spin } from "./mutations";
import { useMachineBoard, useSpinConfig, type CatsPublic, type ScratchPublic } from "./queries";
import type { PondPublic } from "./engine/pond";

/**
 * 遊び場（画面案 Y01）と景品交換所（Y03・Y03m・Y03w）。マークアップとクラスは画面案のまま（見た目は oshi.css）。
 * 単位は「コイン」（DB の列名は balls のまま）。はじめて開くと1,000コイン。
 */
type Game = "cats" | "scratch" | "pond";

const Refresh = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="refresh" onClick={onClick}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </svg>
    更新
  </button>
);

function Group({ title, sub, left, onRefresh }: { title: string; sub: string; left?: React.ReactNode; onRefresh?: () => void }) {
  return (
    <div className="grp">
      <div>
        <h2>{title}</h2>
        <span>{sub}</span>
        {left && <span className="lft">{left}</span>}
      </div>
      {onRefresh && <Refresh onClick={onRefresh} />}
    </div>
  );
}

const Left = ({ used, cap, unit }: { used: number; cap: number | null; unit: string }) =>
  cap == null ? null : (
    <>
      今日のこり <b style={{ fontFamily: "var(--font-figure)", color: "var(--ink)" }}>{formatNum(Math.max(0, cap - used))}</b> / {formatNum(cap)}
      {unit}
    </>
  );

function Mach({ img, name, action, onClick, vec }: { img: string; name: string; action: string; onClick: () => void; vec?: boolean }) {
  return (
    <button type="button" className="mach" onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`thumb${vec ? " vec" : ""}`} src={img} alt="" />
      <div className="t">
        <b>{name}</b>
      </div>
      <span className="btn-line">{action}</span>
    </button>
  );
}

/** 池・レース・券の3つ（自分専用）。押すとシートで遊ぶ */
function UnitGroup<P>({ game, title, sub, unit, img, action, label, onOpen }: { game: Game; title: string; sub: string; unit: string; img: string; action: string; label: (p: P, slot: number) => string; onOpen: (g: Game, slot: number) => void }) {
  const q = useUnits<P>(game);
  const units = q.data?.units ?? [];
  return (
    <>
      <Group title={title} sub={sub} left={q.data && <Left used={q.data.used} cap={q.data.cap} unit={unit} />} onRefresh={() => void play(game, { action: "refresh" })} />
      {units.length === 0 ? (
        <p className="fnote" style={{ padding: "10px 0" }}>{q.failed ?? "用意しています…"}</p>
      ) : (
        units.map((u) => <Mach key={u.slot} img={img} vec name={label(u.public, u.slot)} action={action} onClick={() => onOpen(game, u.slot)} />)
      )}
    </>
  );
}

/** 遊び場（画面案 Y01） */
export function PachiPage() {
  const me = useMe();
  const board = useMachineBoard();
  const cfg = useSpinConfig();
  const balls = me.data?.wallet?.balls ?? 0;
  const points = me.data?.wallet?.points ?? 0;
  const [sheet, setSheet] = useState<"lend" | "cashout" | null>(null);
  const [game, setGame] = useState<{ g: Game; slot: number } | null>(null);
  const [mach, setMach] = useState<number | null>(null);
  const [first, setFirst] = useState<number | null>(null);
  useEffect(() => {
    void firstCoins(false).then((r) => r?.available && setFirst(r.amount ?? 1000));
  }, []);
  const m = board.data?.find((x) => x.id === mach);
  const open = (g: Game, slot: number) => setGame({ g, slot });

  return (
    <>
      <div className="wallet">
        <div className="l">
          <span>持ちコイン</span>
          <b>
            {formatNum(balls)}
            <small>コイン</small>
          </b>
        </div>
        <div className="r">
          <button type="button" onClick={() => setSheet("lend")}>
            コインを借りる
          </button>
          <button type="button" onClick={() => setSheet("cashout")} disabled={balls <= 0}>
            精算
          </button>
        </div>
      </div>

      {!board.data ? (
        <Loading error={board.error} />
      ) : (
        board.data.length > 0 && (
          <>
            <Group title="パチンコ・スロット" sub={`1回転 ${cfg.cost}コイン`} />
            {board.data.map((x, i) => (
              <Mach key={x.id} img={i >= board.data!.length / 2 ? "/machines/front_jug.png" : "/machines/front_umi.png"} name={x.name} action="打つ" onClick={() => setMach(x.id)} />
            ))}
          </>
        )
      )}
      <UnitGroup<PondPublic> game="pond" title="釣り堀" sub="自然物に投げて合わせる・根魚と回遊魚" unit="投" img="/machines/front_pond.svg" action="釣る" label={(p) => p.name} onOpen={open} />
      <UnitGroup<CatsPublic> game="cats" title="猫競馬" sub="猫を選んで走らせる" unit="レース" img="/machines/front_cat.svg" action="走らせる" label={(_, s) => `第${s}レース`} onOpen={open} />
      <UnitGroup<ScratchPublic> game="scratch" title="スクラッチ" sub="削って当たりを見る" unit="枚" img="/machines/front_scratch.svg" action="削る" label={(p) => `${p.kind}券`} onOpen={open} />
      <p className="fnote" style={{ marginTop: 14 }}>
        台・池・レースはあなたの分だけ。「更新」で何度でも引き直せます。釘や設定、池の状態は見えません。
        <Link href="/play/prizes" style={{ boxShadow: "inset 0 -1px 0 var(--ink)", marginLeft: 4 }}>
          景品交換所
        </Link>
      </p>

      <Sheet open={!!m} onClose={() => setMach(null)} title={m?.name ?? ""}>
        {m && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p className="fnote">
              今日 {formatNum(m.spins)}回転・当たり {formatNum(m.hits)}・大当たり {m.big_hits}・最大 {formatNum(m.max_payout)}コイン
            </p>
            <div className="two-btn">
              {[1, cfg.max].map((n) => (
                <ActionForm key={n} action={spin} className="">
                  <input type="hidden" name="machine" value={m.id} />
                  <input type="hidden" name="spins" value={n} />
                  <button type="submit" className={n === 1 ? "btn-line" : "btn-ink"} style={{ width: "100%", height: 46, justifyContent: "center", borderRadius: "var(--r-m)" }} disabled={balls < cfg.cost * n}>
                    {n}回転・{formatNum(cfg.cost * n)}コイン
                  </button>
                </ActionForm>
              ))}
            </div>
          </div>
        )}
      </Sheet>
      <Sheet open={sheet === "lend"} onClose={() => setSheet(null)} title="コインを借りる">
        <ActionForm action={lend} className="flex flex-col gap-3">
          <label className="flex items-center gap-3 text-sm text-sub">
            使うpt
            <input name="points" type="number" min={1} max={points} defaultValue={Math.min(1000, points)} className="h-12 flex-1 rounded-m bg-fill px-3.5 text-[15px] text-ink outline-none" />
          </label>
          <p className="fnote">
            1pt で {cfg.rateIn}コイン。いまの残高 {formatNum(points)}pt
          </p>
          <button type="submit" className="btn-big">
            借りる
          </button>
        </ActionForm>
      </Sheet>
      <Sheet open={sheet === "cashout"} onClose={() => setSheet(null)} title="精算する">
        <ActionForm action={cashout} className="flex flex-col gap-3">
          <label className="flex items-center gap-3 text-sm text-sub">
            コイン
            <input key={balls} name="balls" type="number" min={1} max={balls} defaultValue={balls || 1} className="h-12 flex-1 rounded-m bg-fill px-3.5 text-[15px] text-ink outline-none" />
          </label>
          <p className="fnote">1コインを {cfg.rateOut}pt にもどします。</p>
          <button type="submit" className="btn-big">
            精算する
          </button>
        </ActionForm>
      </Sheet>
      <Sheet open={game !== null} onClose={() => setGame(null)} title={game?.g === "cats" ? "猫競馬" : game?.g === "pond" ? "釣り堀" : "スクラッチ"} tall>
        {game?.g === "cats" && <CatsPanel coins={balls} slot={game.slot} />}
        {game?.g === "scratch" && <ScratchPanel coins={balls} slot={game.slot} />}
        {game?.g === "pond" && <PondPanel coins={balls} slot={game.slot} />}
      </Sheet>
      <Sheet open={first !== null} onClose={() => setFirst(null)} title={`はじめての ${formatNum(first ?? 1000)}コイン`}>
        <div className="pb-1 text-center">
          <p className="text-[13px] leading-relaxed text-sub">
            遊び場へようこそ。
            <br />
            遊んで、景品交換所で「はじめての一枚」と交換すると、クエスト達成で <b className="text-ink">+700pt</b>
          </p>
          <button
            type="button"
            className="btn-big mt-5"
            onClick={async () => {
              await firstCoins(true);
              setFirst(null);
            }}
          >
            もらう
          </button>
        </div>
      </Sheet>
    </>
  );
}

/** 景品交換所（画面案 Y03・Y03m・Y03w） */
export function PrizePage() {
  const me = useMe();
  const prizes = useListings("prize");
  const balls = me.data?.wallet?.balls ?? 0;
  const mail = useMailStatus(!!me.data?.profile);
  const toast = useToast();
  const [kind, setKind] = useState<"sticker" | "book">("sticker");
  // メールがまだの人が「交換」を押した景品（Y03m のシート）。price=0 は「もう一度送る」
  const [mailFor, setMailFor] = useState<{ id: number; name: string; price: number } | null>(null);
  const [ask, setAsk] = useState<{ id: number; name: string; price: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelAsk, setCancelAsk] = useState(false);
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

  const doExchange = async () => {
    if (!ask) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("requestId", crypto.randomUUID());
    fd.set("listingId", String(ask.id));
    const r = await exchange(fd);
    setBusy(false);
    setAsk(null);
    toast(r?.message ?? (r?.ok ? "交換しました" : "交換できませんでした"));
  };

  const list = (prizes.data ?? []).filter((p) => (kind === "sticker" ? !!p.sticker_type : !!p.book_type));

  return (
    <>
      {hold && (
        <p className="notice info">
          {hold.name}の交換は、確認待ちです。{mail.data?.pending_email ? <b>{mail.data.pending_email}</b> : "登録したメール"} に届いたメールのボタンを押すと、交換が終わります。
          <br />
          <a href="#" onClick={(e) => (e.preventDefault(), void finish(true))}>
            押したので交換を終える
          </a>
          　
          <a href="#" onClick={(e) => (e.preventDefault(), setMailFor({ id: hold.listing_id, name: hold.name, price: 0 }))}>
            もう一度送る
          </a>
          　
          <a href="#" onClick={(e) => (e.preventDefault(), setCancelAsk(true))}>
            やめてコインを戻す
          </a>
        </p>
      )}
      <SegTabs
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
        <div className="empty-c">
          <b>いま交換できる景品はありません</b>
        </div>
      ) : (
        list.map((p) => {
          const name = p.sticker_type?.name ?? p.book_type?.name ?? "景品";
          const held = hold?.listing_id === p.id;
          const short = balls < p.price;
          const sub = [p.per_user_limit === 1 ? "1回だけ" : p.per_user_limit ? `1人${p.per_user_limit}回` : null, p.sticker_type?.rarity ? RARITY[p.sticker_type.rarity] ?? p.sticker_type.rarity : "シール帳"].filter(Boolean).join("・");
          return (
            <div key={p.id} className="prize">
              <div className="ph">{p.sticker_type ? <Art name={name} path={p.sticker_type.image_path} /> : <span className="fnote">シール帳</span>}</div>
              <div className="t">
                <b>{name}</b>
                <span>{sub}</span>
              </div>
              <button
                type="button"
                className={`btn-line${held ? " off" : ""}`}
                disabled={held}
                onClick={() =>
                  short
                    ? toast(`コインが ${formatNum(p.price - balls)} 足りません`)
                    : hold && noMail
                      ? toast("取っておいている景品の確認が終わってから交換できます")
                      : noMail
                        ? setMailFor({ id: p.id, name, price: p.price })
                        : setAsk({ id: p.id, name, price: p.price })
                }
              >
                {held ? "確認待ち" : `${formatNum(p.price)}コイン`}
              </button>
            </div>
          );
        })
      )}
      {noMail && !hold && <p className="fnote" style={{ marginTop: 14 }}>景品と交換するときに、メールを登録します（勝った分を守るため）。クエスト「遊び場で景品と交換する」（+700pt）もそこで達成です。</p>}

      <Confirm
        open={!!ask}
        title={ask ? `${ask.name}と交換しますか？` : ""}
        body={ask ? `${formatNum(ask.price)}コインを使います。交換した景品はバッグに入ります。` : undefined}
        okLabel="交換する"
        busy={busy}
        onOk={doExchange}
        onCancel={() => setAsk(null)}
      />
      {/* 画面案 Y03m：交換の前にメールを登録する。price=0 は「もう一度送る」 */}
      <Sheet open={!!mailFor} onClose={() => setMailFor(null)} title="交換の前に">
        {mailFor && (
          <>
            <b className="figure block text-lg leading-snug">
              勝った分を守るため、
              <br />
              メールを登録してください
            </b>
            <p className="mt-2 text-[13px] leading-relaxed text-sub">
              {mailFor.price > 0 ? `${mailFor.name}（${formatNum(mailFor.price)}コイン）と交換します。` : ""}確認メールのボタンを押すと、交換が終わります。
            </p>
            <ActionForm
              action={mailFor.price > 0 ? holdExchange : linkEmail}
              className="mt-4 flex flex-col gap-3"
              onDone={(r) => r?.ok && (setMailFor(null), toast("確認メールを送りました"))}
            >
              <input type="hidden" name="listingId" value={mailFor.id} />
              <input name="email" type="email" required autoComplete="email" placeholder="メールアドレス" className="h-12 rounded-m bg-fill px-3.5 text-[15px] outline-none" />
              <button type="submit" className="btn-big">
                確認メールを送る
              </button>
            </ActionForm>
            <p className="fnote mt-2">コインは確認が終わるまで取っておきます。メールは、パスワードの再設定にも使えます。</p>
            <button type="button" className="btn-sub mt-2" onClick={() => setMailFor(null)}>
              あとで
            </button>
          </>
        )}
      </Sheet>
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

    </>
  );
}

const RARITY: Record<string, string> = { common: "コモン", rare: "レア", epic: "エピック", legend: "レジェンド", legendary: "レジェンド" };
