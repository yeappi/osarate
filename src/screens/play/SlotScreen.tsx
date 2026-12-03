"use client";

import { useRef, useState } from "react";
import { formatNum } from "@/domain/format";
import type { SlotPublic } from "@/minigame/engine/slot";
import { play } from "@/minigame/mutations";
import { useUnits } from "@/minigame/useUnits";
import { Meter, Note, Notice, TextLink, cx } from "@/ui";
import { GameFrame, Preparing, useCoins } from "./GameFrame";
import { SlotSymbol, type Sym } from "./SlotSymbol";

type Game = { role: string | null; small: number; bonus: "BIG" | "REG" | null; payout: number; stake: number };
const ALL: Sym[] = ["seven", "bar", "bell", "grape", "cherry", "replay", "piero"];
const rnd = (): Sym => ALL[Math.floor(Math.random() * ALL.length)];
// 小役ごとの中段の揃い（チェリーは左だけ）
const LINE: Record<string, [Sym | null, Sym | null, Sym | null]> = {
  replay: ["replay", "replay", "replay"],
  grape: ["grape", "grape", "grape"],
  cherry: ["cherry", null, null],
  piero: ["piero", "piero", "piero"],
  bell: ["bell", "bell", "bell"],
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 外れの中段（3つ揃わないように） */
function missLine(): [Sym, Sym, Sym] {
  for (;;) {
    const l: [Sym, Sym, Sym] = [rnd(), rnd(), rnd()];
    if (l[0] === "cherry") continue;
    if (!(l[0] === l[1] && l[1] === l[2]) && !(l[0] === "seven" && l[1] === "seven")) return l;
  }
}

/**
 * スロット マイジャグルⅥ（画面案 Y04）。①で回して左を止め、②で中、③で右。
 * ボーナスが成立していたら、止めたあとに「Let's GO!」が光る（後告知）。もう一度①②③で揃えると、ボーナスの払い出し
 */
export function SlotScreen({ slot }: { slot: number }) {
  const q = useUnits<SlotPublic>("slot");
  const coins = useCoins();
  const [reels, setReels] = useState<Sym[][]>([[rnd(), "seven", rnd()], [rnd(), "seven", rnd()], [rnd(), "seven", rnd()]]);
  const [stopped, setStopped] = useState(3);
  const [phase, setPhase] = useState<"idle" | "spin" | "pe" | "align">("idle");
  const [game, setGame] = useState<Game | null>(null);
  const [line, setLine] = useState<[Sym | null, Sym | null, Sym | null]>([null, null, null]);
  const [spent, setSpent] = useState(0);
  const [got, setGot] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [fast, setFast] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // 1000円分（50枚）ずつサーバーでまとめて抽選した結果。①を押すたびに1ゲームずつ見せる（SPEC §19-53）
  const queue = useRef<Game[]>([]);
  const [credit, setCredit] = useState(0);
  const unit = q.data?.units.find((u) => u.slot === slot);
  const left = q.data ? Math.max(0, (q.data.cap ?? 0) - q.data.used) : 0;

  const spinFrom = (from: number) => {
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => setReels((rs) => rs.map((r, i) => (i >= from ? [rnd(), rnd(), rnd()] : r))), fast ? 50 : 80);
  };
  const stopReel = (i: number, mid: Sym) => {
    setReels((rs) => rs.map((r, j) => (j === i ? [rnd(), mid, rnd()] : r)));
    setStopped(i + 1);
    if (i < 2) spinFrom(i + 1);
    else if (timer.current) clearInterval(timer.current);
  };

  const press = async (i: number) => {
    if (phase === "idle" && i === 0) {
      setMsg(null);
      setNote(null);
      setPhase("spin");
      setStopped(0);
      spinFrom(0);
      if (!queue.current.length) {
        const r = await play("slot", { action: "batch", slot });
        if (!r.ok) {
          if (timer.current) clearInterval(timer.current);
          setStopped(3);
          setPhase("idle");
          return setMsg(r.message ?? "回せませんでした");
        }
        queue.current = (r.result as unknown as { games: Game[] }).games;
        setCredit((r.result as unknown as { credit: number }).credit);
      }
      const g = queue.current.shift()!;
      setCredit((c) => c - g.stake + (g.bonus ? 0 : g.payout));
      setGame(g);
      setSpent((v) => v + g.stake);
      const l = g.role && LINE[g.role] && g.small > 0 ? LINE[g.role] : missLine();
      const filled: [Sym, Sym, Sym] = [l[0] ?? rnd(), l[1] ?? rnd(), l[2] ?? rnd()];
      if (filled[1] === filled[0] && filled[2] === filled[0] && !(g.role && g.small > 0)) filled[2] = filled[0] === "bell" ? "grape" : "bell";
      setLine(filled);
      await sleep(120);
      stopReel(0, filled[0]);
      return;
    }
    if (phase === "spin" && i === stopped && game) {
      stopReel(i, line[i]!);
      if (i === 2) {
        if (game.small > 0) setNote(`+${game.small}`);
        if (game.bonus) {
          setPhase("pe");
          setStopped(3);
        } else {
          setGot((v) => v + game.payout);
          setPhase("idle");
        }
      }
      return;
    }
    if (phase === "pe" && i === 0) {
      // 揃える
      setPhase("align");
      setStopped(0);
      spinFrom(0);
      await sleep(150);
      const bl: [Sym, Sym, Sym] = game?.bonus === "BIG" ? ["seven", "seven", "seven"] : ["seven", "seven", "bar"];
      setLine(bl);
      stopReel(0, bl[0]);
      return;
    }
    if (phase === "align" && i === stopped && game) {
      stopReel(i, line[i]!);
      if (i === 2) {
        setNote(`${game.bonus} +${formatNum(game.payout)}`);
        setCredit((c) => c + game.payout);
        setGot((v) => v + game.payout);
        setPhase("idle");
        setGame(null);
      }
    }
  };

  if (!q.data || !unit)
    return (
      <GameFrame title={`${slot + 3}番台 マイジャグルⅥ`}>
        <Preparing failed={q.failed} retry={q.retry} error={q.error} />
      </GameFrame>
    );
  const lamp = phase === "pe" || phase === "align";
  const active = phase === "idle" || phase === "pe" ? 0 : stopped;

  return (
    <GameFrame title={`${unit.public.name} ${unit.public.model}`}>
      <div className="flex items-center gap-3 text-xs text-ink-3">
        <span className="whitespace-nowrap">
          今日のこり<b className="figure mx-0.5 text-[15px] text-ink">{formatNum(left)}</b>/ {formatNum(q.data.cap ?? 0)}G
        </span>
        <span className="whitespace-nowrap">
          クレジット<b className="figure mx-0.5 text-[15px] text-ink">{Math.max(0, credit)}</b>
        </span>
        <Meter pct={q.data.cap ? (left / q.data.cap) * 100 : 0} className="flex-1" />
      </div>

      <div className="relative mx-auto mt-3 w-[92%] overflow-hidden rounded-[6px] shadow-[0_10px_24px_rgba(43,39,34,.22)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={lamp ? "/machines/jug_pe.png" : "/machines/jug_normal.png"} alt="マイジャグルⅥ" className="block w-full [image-rendering:pixelated]" />
        <div className="absolute left-[8%] top-[13.3%] grid h-[45.4%] w-[84%] grid-cols-3 grid-rows-1 gap-[2.2%] bg-[#1b1b1d]">
          {reels.map((r, i) => (
            <div key={i} className="grid min-h-0 grid-rows-[repeat(3,minmax(0,1fr))] bg-[#f3efe4] px-[12%] py-[6%]">
              {r.map((s, j) => (
                <SlotSymbol key={j} s={s} className="h-full min-h-0 w-full" />
              ))}
            </div>
          ))}
        </div>
        <div className="absolute left-[38.6%] top-[66.2%] flex h-[7.4%] w-[24.6%] items-center justify-end bg-[#1b0a0a] pr-[2%] font-mono text-[clamp(12px,4vw,20px)] font-bold text-[#ff6b3d]">
          {note ?? "0"}
        </div>
      </div>

      {msg && <Notice kind="error" className="mt-3">{msg}</Notice>}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {["① 左", "② 中", "③ 右"].map((label, i) => (
          <button
            key={label}
            type="button"
            disabled={i !== active || (phase === "idle" && !queue.current.length && (coins < 50 || left <= 0))}
            onClick={() => void press(i)}
            className={cx(
              "h-[52px] rounded-l text-[15px] font-semibold transition active:scale-[0.97]",
              i === active ? (i === 1 ? "bg-[#2fbf6a] text-white shadow-[0_0_0_3px_rgba(47,191,106,.25)]" : "bg-primary text-on-primary") : "bg-fill text-ink-3",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <Note className="mt-3">50枚ずつクレジットに入れて打ちます（やめても、クレジットの分は持ちコインに戻っています）。ペカったら、左から3つ押して揃えます。</Note>
      <div className="mt-3 flex items-center justify-between text-xs text-ink-2">
        <span>
          この台の投資 <b className="text-ink">{formatNum(spent)}コイン</b>・戻り <b className="text-ink">{formatNum(got)}</b>
        </span>
        <span className="flex gap-3">
          <TextLink href="/play">やめる</TextLink>
          <button type="button" className={cx(fast ? "font-semibold text-ink" : "text-ink-3")} onClick={() => setFast((v) => !v)}>
            ⏩ 2倍
          </button>
        </span>
      </div>
      <p className="mt-2 text-[11px] text-ink-3">
        {unit.public.games}G・BIG {unit.public.big}・REG {unit.public.reg}・ボーナス後 {unit.public.sinceBonus}G
      </p>
    </GameFrame>
  );
}
