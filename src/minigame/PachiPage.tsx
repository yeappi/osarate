"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Empty, Seg, Sheet } from "@/components/ui";
import { useListings, useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { cashout, exchange, lend, spin } from "./mutations";
import { useMachineBoard, useSpinConfig } from "./queries";

/**
 * 遊び場（画面案 Y01 入口・Y03 景品交換所）。minigame 層に閉じ込める。
 * いまある仕組み（台・玉・景品交換）の上で見た目を合わせた。コインへの名前替え、猫競馬・スクラッチ・釣り堀は DB が要るので後の回（docs/REBUILD.md §2）。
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

  return (
    <div>
      {/* 持ち玉（画面案 .wallet） */}
      <div className="flex items-center gap-3 rounded-l bg-tile px-4 py-3.5">
        <div className="flex-1">
          <span className="block text-[11px] text-ink-3">持ち玉</span>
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
            <span className="text-xs text-ink-3">1回転 {cfg.cost}玉</span>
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
                    <span className="text-[11px] text-ink-3">最大 {formatNum(m.max_payout)}玉</span>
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
              {[
                ["釣り堀", "池に投げて、合わせて釣る"],
                ["猫競馬", "猫に賭けて走らせる"],
                ["スクラッチ", "削って当たりを見る"],
              ].map(([name, sub]) => (
                <li key={name} className="flex items-center gap-3 border-b border-line py-3.5 opacity-60">
                  <div className="flex-1">
                    <b className="block text-[15px] font-semibold">{name}</b>
                    <span className="text-xs text-ink-3">{sub}</span>
                  </div>
                  <span className="text-[11px] text-ink-3">準備中</span>
                </li>
              ))}
            </ul>
          </div>
        </>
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
                  <span className="text-xs text-ink-3">{formatNum(p.price)}玉</span>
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

      <Sheet open={sheet === "lend"} onClose={() => setSheet(null)} title="玉を借りる">
        <ActionForm action={lend} className="flex flex-col gap-3">
          <label className="flex items-center gap-3 text-sm text-sub">
            使うpt
            <input name="points" type="number" min={1} max={points} defaultValue={Math.min(1000, points)} className="h-12 flex-1 rounded-m bg-fill px-3.5 text-[15px] text-ink outline-none" />
          </label>
          <p className="fnote">
            1pt で {cfg.rateIn}玉。いまの残高 {formatNum(points)}pt
          </p>
          <button type="submit" className="btn-big">
            借りる
          </button>
        </ActionForm>
      </Sheet>
      <Sheet open={sheet === "cashout"} onClose={() => setSheet(null)} title="精算する">
        <ActionForm action={cashout} className="flex flex-col gap-3">
          <label className="flex items-center gap-3 text-sm text-sub">
            玉
            <input key={balls} name="balls" type="number" min={1} max={balls} defaultValue={balls || 1} className="h-12 flex-1 rounded-m bg-fill px-3.5 text-[15px] text-ink outline-none" />
          </label>
          <p className="fnote">1玉で {cfg.rateOut}pt にもどします。</p>
          <button type="submit" className="btn-big">
            精算する
          </button>
        </ActionForm>
      </Sheet>
    </div>
  );
}
