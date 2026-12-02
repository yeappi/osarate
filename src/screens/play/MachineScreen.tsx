"use client";

import { formatNum } from "@/domain/format";
import { spin } from "@/minigame/mutations";
import { useMachineBoard, useSpinConfig } from "@/minigame/queries";
import { Button, ButtonPair, Loading, Note, useAction, useToast } from "@/ui";
import { GameFrame, useCoins } from "./GameFrame";

/** パチンコ・スロットの台（画面案 Y02・Y04。演出は台のエンジンを移すときに作る） */
export function MachineScreen({ id }: { id: number }) {
  const board = useMachineBoard();
  const cfg = useSpinConfig();
  const coins = useCoins();
  const act = useAction(spin);
  const toast = useToast();
  const m = board.data?.find((x) => x.id === id);
  if (!m)
    return (
      <GameFrame title="台">
        <Loading error={board.error} />
      </GameFrame>
    );
  return (
    <GameFrame title={m.name}>
      <div className="grid h-[260px] place-items-center rounded-l bg-tile">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={id % 2 ? "/machines/front_umi.png" : "/machines/front_jug.png"} alt="" className="h-[200px] [image-rendering:pixelated]" />
      </div>
      <p className="mt-3 text-center text-xs text-ink-3">
        今日 {formatNum(m.spins)}回転・当たり {formatNum(m.hits)}・大当たり {m.big_hits}・最大 {formatNum(m.max_payout)}コイン
      </p>
      {act.result?.message && <p className="mt-4 text-center text-sm font-semibold">{act.result.message}</p>}
      <ButtonPair className="mt-5">
        {[1, cfg.max].map((n) => (
          <Button
            key={n}
            kind={n === 1 ? "secondary" : "primary"}
            disabled={act.pending || coins < cfg.cost * n}
            onClick={async () => {
              const r = await act.run({ machine: m.id, spins: n });
              if (r && !r.ok) toast(r.message ?? "回せませんでした");
            }}
          >
            {n}回転・{formatNum(cfg.cost * n)}コイン
          </Button>
        ))}
      </ButtonPair>
      <Note className="text-center">1回転 {cfg.cost}コイン。</Note>
    </GameFrame>
  );
}
