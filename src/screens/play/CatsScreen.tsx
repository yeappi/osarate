"use client";

import { useState } from "react";
import { formatNum } from "@/domain/format";
import { play } from "@/minigame/mutations";
import type { CatsPublic } from "@/minigame/queries";
import { useUnits } from "@/minigame/useUnits";
import { Button, Meter, Note, Notice, Row, cx } from "@/ui";
import { GameFrame, Preparing, useCoins } from "./GameFrame";

type Result = { order: number[]; winner: number; payout: number; cats: string[]; pick: number; bet: number };
const BETS = [250, 500, 1000];
const MOOD: Record<string, number> = { ごきげん: 3, ふつう: 2, ねむそう: 1 };


/** 猫競馬（画面案 Y06・Y09・Y09l）：猫を選び、賭けて走らせる */
export function CatsScreen({ slot }: { slot: number }) {
  const q = useUnits<CatsPublic>("cats");
  const coins = useCoins();
  const [pick, setPick] = useState<number | null>(null);
  const [bet, setBet] = useState(250);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const unit = q.data?.units.find((u) => u.slot === slot);

  if (!q.data || !unit)
    return (
      <GameFrame title={`第${slot}レース`}>
        <Preparing failed={q.failed} retry={q.retry} error={q.error} />
      </GameFrame>
    );
  const cats = unit.public.cats;
  const left = (q.data.cap ?? 0) - q.data.used;

  const run = async () => {
    if (pick === null) return;
    setBusy(true);
    setMsg(null);
    const r = await play("cats", { action: "play", slot, pick, bet });
    setBusy(false);
    if (!r.ok) return setMsg(r.message ?? "走らせられませんでした");
    setResult(r.result as Result);
    setPick(null);
  };

  if (result) {
    const won = result.payout > 0;
    return (
      <GameFrame title={`第${slot}レース`}>
        <div className="pt-6 text-center">
          <span className="text-xs tracking-[0.2em] text-ink-3">{won ? "あたり" : "はずれ"}</span>
          <b className="mt-1 block font-figure text-[26px] font-semibold">1着 {result.cats[result.winner]}</b>
          <p className="mt-1 text-xs text-ink-3">
            {formatNum(result.bet)}コイン × {result.cats[result.pick]}
            {won ? "" : "・戻りません"}
          </p>
          {won && (
            <div className="figure mt-3 text-[30px]">
              +{formatNum(result.payout)}
              <small className="ml-0.5 text-sm">コイン</small>
            </div>
          )}
        </div>
        <div className="mt-5">
          {result.order.map((c, i) => (
            <Row key={c} lead={<span className="figure w-6 text-center">{i + 1}</span>} title={<span className={cx(c !== result.pick && "font-normal")}>{result.cats[c]}</span>} />
          ))}
        </div>
        <Button size="lg" className="mt-6" onClick={() => setResult(null)}>
          もう1レース
        </Button>
      </GameFrame>
    );
  }

  return (
    <GameFrame title={`第${slot}レース`}>
      <div className="flex items-center gap-3 text-xs text-ink-3">
        <span className="whitespace-nowrap">
          今日のこり<b className="figure mx-0.5 text-[15px] text-ink">{formatNum(Math.max(0, left))}</b>/ {formatNum(q.data.cap ?? 0)}レース
        </span>
        <Meter pct={q.data.cap ? (left / q.data.cap) * 100 : 0} className="flex-1" />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/machines/track_start.svg" alt="6匹の猫がスタートラインに並んでいる" className="mt-3 w-full rounded-m" />
      <div className="mt-2">
        {cats.map((c, i) => (
          <button
            key={c.name}
            type="button"
            aria-pressed={pick === i}
            onClick={() => setPick(i)}
            className={cx("flex w-full items-center gap-3 rounded-m px-1.5 py-[5px] text-left", pick === i && "shadow-[inset_0_0_0_2px_var(--t-ink)]")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/machines/cat_${i}.svg`} alt="" className="h-7 w-9 flex-none" />
            <span className="flex flex-1 items-center gap-2">
              <b className="text-sm font-semibold">{c.name}</b>
              <Pips n={MOOD[c.mood] ?? 2} />
            </span>
            <b className="figure text-base">×{c.odds.toFixed(1)}</b>
            <span className={cx("grid h-4 w-4 place-items-center rounded-full border-[1.5px]", pick === i ? "border-ink" : "border-ink-3")}>{pick === i && <i className="h-2 w-2 rounded-full bg-ink" />}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        {BETS.map((b) => (
          <button key={b} type="button" onClick={() => setBet(b)} disabled={coins < b} className={cx("h-9 flex-1 rounded-full text-[13px] font-semibold disabled:opacity-40", bet === b ? "bg-primary text-on-primary" : "bg-fill text-ink")}>
            {formatNum(b)}
          </button>
        ))}
        <span className="text-xs text-ink-3">コイン</span>
      </div>
      {msg && <Notice kind="error" className="mt-3">{msg}</Notice>}
      <Button size="lg" className="mt-4" disabled={pick === null || busy || coins < bet || left <= 0} onClick={run}>
        {pick === null ? "猫を選んでください" : coins < bet ? "コインが足りません" : `${cats[pick].name}に ${formatNum(bet)}コインで走らせる`}
      </Button>
      <Note className="mt-2.5">オッズは今日のこのレースだけの数字です。順位は走らせた時点で決まっていて、道中は演出です。</Note>
    </GameFrame>
  );
}

/** 調子（点3つ） */
const Pips = ({ n }: { n: number }) => (
  <span className="flex gap-[3px]" aria-label={`調子 ${n}/3`}>
    {[0, 1, 2].map((i) => (
      <i key={i} className={cx("h-[5px] w-[5px] rounded-full", i < n ? "bg-ink" : "bg-hair")} />
    ))}
  </span>
);
