"use client";

import { useState } from "react";
import { formatNum } from "@/domain/format";
import { play } from "@/minigame/mutations";
import type { ScratchPublic } from "@/minigame/queries";
import { useUnits } from "@/minigame/useUnits";
import { Button, Notice, cx } from "@/ui";
import { GameFrame, Preparing, useCoins } from "./GameFrame";

/** スクラッチ（画面案 Y07）：削って、同じ絵が3つそろうと当たり */
export function ScratchScreen({ slot }: { slot: number }) {
  const q = useUnits<ScratchPublic>("scratch");
  const coins = useCoins();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{ grid: string[]; mult: number; payout: number } | null>(null);
  const unit = q.data?.units.find((u) => u.slot === slot);
  const title = unit ? `${unit.public.kind}券` : "スクラッチ";

  if (!q.data || !unit)
    return (
      <GameFrame title={title}>
        <Preparing failed={q.failed} retry={q.retry} error={q.error} />
      </GameFrame>
    );
  const price = unit.public.price;
  const left = (q.data.cap ?? 0) - q.data.used;

  const scratch = async () => {
    setBusy(true);
    setMsg(null);
    const r = await play("scratch", { action: "play", slot });
    setBusy(false);
    if (!r.ok) return setMsg(r.message ?? "削れませんでした");
    setResult(r.result as never);
  };

  return (
    <GameFrame title={title}>
      <div className="rounded-l bg-tile p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <b className="font-figure text-lg font-semibold">{unit.public.kind}のスクラッチ</b>
          <span className="text-xs text-ink-3">{formatNum(price)}コイン</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={cx("grid aspect-square place-items-center rounded-m text-3xl", result ? "bg-surface" : "bg-[repeating-linear-gradient(45deg,#c9c9cf_0_6px,#d6d6db_6px_12px)]")}>
              {result?.grid[i]}
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-ink-2">同じ絵が3つそろうと当たり</p>
      </div>
      {result && (
        <p className="mt-5 text-center">
          {result.payout > 0 ? (
            <b className="figure text-2xl">
              当たり +{formatNum(result.payout)}
              <small className="ml-0.5 text-sm">コイン</small>
            </b>
          ) : (
            <span className="text-sm text-ink-2">はずれ</span>
          )}
        </p>
      )}
      {msg && <Notice kind="error" className="mt-3">{msg}</Notice>}
      <p className="mt-4 text-center text-xs text-ink-3">
        今日のこり {formatNum(Math.max(0, left))} / {formatNum(q.data.cap ?? 0)} 枚
      </p>
      <Button size="lg" className="mt-3" disabled={busy || (!result && (coins < price || left <= 0))} onClick={result ? () => setResult(null) : scratch}>
        {result ? "つぎの券へ" : coins < price ? "コインが足りません" : `${formatNum(price)}コインで削る`}
      </Button>
    </GameFrame>
  );
}
