"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Empty, Seg, Sheet } from "@/components/ui";
import { useListings, useMailStatus, useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { CatsPanel, ScratchPanel } from "./GamesPanels";
import { cashout, exchange, firstCoins, lend, spin } from "./mutations";
import { useMachineBoard, useSpinConfig } from "./queries";

/**
 * 遊び場（画面案 Y01 入口・Y03 景品交換所）。minigame 層に閉じ込める。
 * 単位は「コイン」（DB の列名は balls のまま）。はじめて開くと1,000コイン。景品交換のクエストにはメール登録が要る。
 * 猫競馬・スクラッチ・釣り堀は後の回（docs/REBUILD.md §2）。
 */
export function PachiPage() {
  const me = useMe();
  const board = useMachineBoard();
  const cfg = useSpinConfig();
  const prizes = useListings("prize");
  const balls = me.data?.wallet?.balls ?? 0;
  const points = me.data?.wallet?.points ?? 0;
  const [tab, setTab] = useState<"play" | "prize">("play");
  const [sheet, setSheet] = useState<"lend" | "cashout" | null>(null);
  const [game, setGame] = useState<"cats" | "scratch" | null>(null);
  const mail = useMailStatus(!!me.data?.profile);
  const [first, setFirst] = useState<number | null>(null);
  useEffect(() => {
    void firstCoins(false).then((r) => r?.available && setFirst(r.amount ?? 1000));
  }, []);

  return (
    <div>
      {/* 持ちコイン（画面案 .wallet） */}
      <div className="flex items-center gap-3 rounded-l bg-tile px-4 py-3.5">
        <div className="flex-1">
          <span className="block text-[11px] text-ink-3">持ちコイン</span>
          <b className="figure text-2xl tabular-nums">{formatNum(balls)}</b>
        </div>
        <button type="button" className="btn-pill bg-surface" onClick={() => setSheet("lend")}>
          借りる
        </button>
        <button type="button" className="btn-pill bg-surface" onClick={() => setSheet("cashout")} disabled={balls <= 0}>
          精算
        </button>
      </div>

      <div className="mt-4">
        <Seg
          items={[
            { value: "play", label: "遊ぶ" },
            { value: "prize", label: "景品交換所" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {tab === "play" && (
        <>
          <div className="mb-1 flex items-baseline justify-between">
            <h2 className="figure text-lg">台</h2>
            <span className="text-xs text-ink-3">1回転 {cfg.cost}コイン</span>
          </div>
          {!board.data ? (
            <Loading error={board.error} />
          ) : board.data.length === 0 ? (
            <Empty title="いま打てる台はありません" />
          ) : (
            <ul>
              {board.data.map((m) => (
                <li key={m.id} className="border-b border-line py-4">
                  <div className="flex items-baseline justify-between">
                    <b className="text-[15px] font-semibold">{m.name}</b>
                    <span className="text-[11px] text-ink-3">最大 {formatNum(m.max_payout)}コイン</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-3">
                    今日 {formatNum(m.spins)}回転・当たり {formatNum(m.hits)}・大当たり {m.big_hits}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[1, cfg.max].map((n) => (
                      <ActionForm key={n} action={spin} className="flex flex-col items-start gap-1">
                        <input type="hidden" name="machine" value={m.id} />
                        <input type="hidden" name="spins" value={n} />
                        <button type="submit" className={n === 1 ? "btn-pill" : "btn-pill bg-primary text-on-primary"} disabled={balls < cfg.cost * n}>
                          {n}回転
                        </button>
                      </ActionForm>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6">
            <h2 className="figure mb-1 text-lg">ほかの遊び</h2>
            <ul>
              {(
                [
                  ["cats", "猫競馬", "猫に賭けて走らせる"],
                  ["scratch", "スクラッチ", "削って、同じ絵が3つで当たり"],
                ] as const
              ).map(([key, name, sub]) => (
                <li key={key}>
                  <button type="button" onClick={() => setGame(key)} className="flex w-full items-center gap-3 border-b border-line py-3.5 text-left">
                    <div className="flex-1">
                      <b className="block text-[15px] font-semibold">{name}</b>
                      <span className="text-xs text-ink-3">{sub}</span>
                    </div>
                    <span className="btn-pill">遊ぶ</span>
                  </button>
                </li>
              ))}
              <li className="flex items-center gap-3 border-b border-line py-3.5 opacity-60">
                <div className="flex-1">
                  <b className="block text-[15px] font-semibold">釣り堀</b>
                  <span className="text-xs text-ink-3">池に投げて、合わせて釣る</span>
                </div>
                <span className="text-[11px] text-ink-3">準備中</span>
              </li>
            </ul>
          </div>
        </>
      )}

      {tab === "prize" && mail.data && !mail.data.has_email && (
        <p className="mb-3 rounded-l bg-fill px-3.5 py-3 text-[12.5px] leading-relaxed text-sub">
          勝った分を守るため、メールを登録してください。クエスト「遊び場で景品と交換する」（+700pt）にも要ります。
          <Link href="/me/edit?tab=account" className="mt-1.5 block font-semibold text-ink underline underline-offset-4">
            メールを登録する
          </Link>
        </p>
      )}
      {tab === "prize" &&
        (!prizes.data ? (
          <Loading error={prizes.error} />
        ) : prizes.data.length === 0 ? (
          <Empty title="いま交換できる景品はありません" />
        ) : (
          <ul>
            {prizes.data.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-b border-line py-3">
                <div className="grid h-16 w-16 flex-none place-items-center rounded-m bg-tile">
                  {p.sticker_type ? (
                    <StickerView name={p.sticker_type.name} imagePath={p.sticker_type.image_path} w={p.sticker_type.width} h={p.sticker_type.height} fixed={52} />
                  ) : (
                    <span className="text-[10px] text-sub">シール帳</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-semibold">{p.sticker_type?.name ?? p.book_type?.name}</b>
                  <span className="text-xs text-ink-3">{formatNum(p.price)}コイン{p.per_user_limit ? `・1人${p.per_user_limit}回` : ""}</span>
                </div>
                <ActionForm action={exchange} className="flex flex-col items-end gap-1">
                  <input type="hidden" name="listingId" value={p.id} />
                  <button type="submit" className="btn-pill" disabled={balls < p.price}>
                    {balls < p.price ? "足りない" : "交換"}
                  </button>
                </ActionForm>
              </li>
            ))}
          </ul>
        ))}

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
      <Sheet open={game !== null} onClose={() => setGame(null)} title={game === "cats" ? "猫競馬" : "スクラッチ"} tall>
        {game === "cats" && <CatsPanel coins={balls} />}
        {game === "scratch" && <ScratchPanel coins={balls} />}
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
    </div>
  );
}
