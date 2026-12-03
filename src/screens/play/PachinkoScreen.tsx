"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatNum } from "@/domain/format";
import type { ChainHit, PachiPublic } from "@/minigame/engine/pachinko";
import { play } from "@/minigame/mutations";
import { useUnits } from "@/minigame/useUnits";
import { Button, Meter, Note, Notice, cx } from "@/ui";
import { GameFrame, Preparing, useCoins } from "./GameFrame";

type Seg = { used: number; hits: ChainHit[]; total: number; yutime: boolean };
type Batch = { spins: number; segments: Seg[] };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rand = () => 1 + Math.floor(Math.random() * 9);
const COLOR = (d: number) => (d === 7 ? "#e3262b" : d % 2 ? "#e3262b" : "#3d7be0");

/**
 * パチンコ 海の話 99（画面案 Y02・Y02c・Y08）。「自動で打つ」で10回転ずつ抽選してもらい、液晶の数字を回して見せる。
 * 当たったら当たりの消化（ST・ゾーン極）までサーバーで決まっていて、それを順に見せる
 */
export function PachinkoScreen({ slot }: { slot: number }) {
  const q = useUnits<PachiPublic>("pachinko");
  const coins = useCoins();
  const router = useRouter();
  const [auto, setAuto] = useState(false);
  const [fast, setFast] = useState(false);
  const [digits, setDigits] = useState<[number, number, number]>([7, 4, 7]);
  const [since, setSince] = useState<number | null>(null);
  const [spent, setSpent] = useState(0);
  const [won, setWon] = useState(0);
  const [show, setShow] = useState<{ hits: ChainHit[]; total: number; yutime: boolean } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const running = useRef(false);
  const autoRef = useRef(false);
  const fastRef = useRef(false);
  autoRef.current = auto;
  fastRef.current = fast;
  const unit = q.data?.units.find((u) => u.slot === slot);
  const left = q.data ? Math.max(0, (q.data.cap ?? 0) - q.data.used) : 0;

  useEffect(() => {
    if (unit && since === null) setSince(unit.public.sinceHit);
  }, [unit, since]);

  // 1000円分ずつサーバーでまとめて抽選した結果（SPEC §19-53）。ここから1回転ずつ見せる。
  // 精算は抽選したときに済んでいる。止めても、残りの回転はここに残って、また打つとそこから続く
  const pending = useRef<Seg[]>([]);
  const nextBatch = useRef<Promise<Batch | string> | null>(null);
  const [rest, setRest] = useState(0);
  const leftSpins = () => pending.current.reduce((a, s) => a + s.used, 0);
  const order = () =>
    play("pachinko", { action: "batch", slot }).then((r) => (r.ok ? (r.result as unknown as Batch) : (r.message ?? "打てませんでした")));

  useEffect(() => {
    if (!auto || running.current) return;
    running.current = true;
    void (async () => {
      while (autoRef.current) {
        if (!pending.current.length) {
          const b = await (nextBatch.current ?? order());
          nextBatch.current = null;
          if (typeof b === "string") {
            setMsg(b);
            setAuto(false);
            break;
          }
          pending.current = b.segments.map((s) => ({ ...s }));
          setRest(leftSpins());
        }
        const seg = pending.current[0];
        const hit = seg.hits.length > 0 || seg.yutime;
        const step = fastRef.current ? 90 : 180;
        // 外れの回転（当たりの1回転は残す）
        while (seg.used > (hit ? 1 : 0) && autoRef.current) {
          const a = rand(), c = rand();
          setDigits([a, rand(), c === a ? (c % 9) + 1 : c]);
          setSince((s) => (s ?? 0) + 1);
          seg.used--;
          setRest(leftSpins());
          // 残りが少なくなったら、次の1000円分を裏で頼んでおく
          if (!nextBatch.current && leftSpins() <= 8 && autoRef.current) nextBatch.current = order();
          await sleep(step);
        }
        if (!autoRef.current) break;
        pending.current.shift();
        setRest(leftSpins());
        if (hit) {
          // リーチ → 当たり
          const d = seg.hits[0]?.digit ?? 7;
          setDigits([d, rand(), d]);
          await sleep(fastRef.current ? 500 : 1100);
          setDigits([d, d, d]);
          await sleep(fastRef.current ? 300 : 700);
          setShow({ hits: seg.hits, total: seg.total, yutime: seg.yutime });
          setWon((v) => v + seg.total);
          setSince(0);
          setAuto(false);
          break;
        }
      }
      running.current = false;
    })();
  }, [auto, slot]);

  // 投資は持ちコインの減り方から数える（サーバーが決めた1回転の値段のまま）
  const startCoins = useRef<number | null>(null);
  useEffect(() => {
    if (startCoins.current === null && coins) startCoins.current = coins;
    if (startCoins.current !== null) setSpent(Math.max(0, startCoins.current - coins + won));
  }, [coins, won]);

  if (!q.data || !unit)
    return (
      <GameFrame title={`${slot}番台 海の話 99`}>
        <Preparing failed={q.failed} retry={q.retry} error={q.error} />
      </GameFrame>
    );

  return (
    <GameFrame title={`${unit.public.name} ${unit.public.model}`}>
      <div className="flex items-center gap-3 text-xs text-ink-3">
        <span className="whitespace-nowrap">
          今日のこり<b className="figure mx-0.5 text-[15px] text-ink">{formatNum(left)}</b>/ {formatNum(q.data.cap ?? 0)}回転
        </span>
        <Meter pct={q.data.cap ? (left / q.data.cap) * 100 : 0} className="flex-1" />
      </div>

      <div className="relative mt-3 overflow-hidden rounded-[6px] shadow-[0_10px_24px_rgba(43,39,34,.18)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={show ? "/machines/umi_hit.png" : "/machines/umi_normal.png"} alt="海の話 99 の盤面" className="block w-full [image-rendering:pixelated]" />
        {/* 液晶 */}
        <div className="absolute left-[25%] top-[17%] flex h-[30%] w-[46.5%] items-center justify-center gap-[6%] bg-[linear-gradient(180deg,#123368,#2272bf)]">
          {digits.map((d, i) => (
            <span key={i} className="font-mono text-[clamp(28px,11vw,52px)] font-black leading-none [text-shadow:0_3px_0_rgba(0,0,0,.45)]" style={{ color: COLOR(d) }}>
              {d}
            </span>
          ))}
        </div>
        {/* 回転数（当たってから） */}
        <div className="absolute left-[38.5%] top-[84.5%] flex h-[7.3%] w-[28%] items-center justify-end bg-[#1b0a0a] pr-[3%] font-mono text-[clamp(14px,5vw,24px)] font-bold text-[#ff8a3d]">
          {since ?? unit.public.sinceHit}
        </div>
      </div>

      <div className="mt-3 flex justify-between text-xs text-ink-2">
        <span>{rest > 0 && <>残り {rest}回転分（精算済み）</>}</span>
        <span>
          この台の投資 <b className="ml-1 text-ink">{formatNum(spent)}コイン</b>
        </span>
      </div>
      {msg && <Notice kind="error" className="mt-3">{msg}</Notice>}
      <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2.5">
        <Button size="md" kind={auto ? "secondary" : "primary"} className="h-[52px] rounded-l" disabled={!auto && !rest && (coins < 250 || left <= 0)} onClick={() => (setMsg(null), setAuto((v) => !v))}>
          {auto ? "止める" : "自動で打つ"}
        </Button>
        <Button size="md" kind={fast ? "primary" : "ghost"} className="h-[52px] rounded-l" onClick={() => setFast((v) => !v)}>
          ⏩ 2倍
        </Button>
        <Button size="md" kind="ghost" className="h-[52px] rounded-l" onClick={() => (setAuto(false), router.push("/play"))}>
          やめる
        </Button>
      </div>
      <Note className="mt-3">1000円分（250コイン）ずつまとめて抽選して、そのぶんを回して見せます。当たったら「右を狙え」の合図。ST中は右打ちで消化します。外れ続けると遊タイムに入ります（当たりから299回転）。</Note>

      {show && <HitResult r={show} onClose={() => (setShow(null), setAuto(true))} />}
    </GameFrame>
  );
}

/** 当たりと消化の結果（画面案 Y08）。1回ずつ順に出す */
function HitResult({ r, onClose }: { r: { hits: ChainHit[]; total: number; yutime: boolean }; onClose: () => void }) {
  const [n, setN] = useState(1);
  useEffect(() => {
    if (n >= r.hits.length) return;
    const t = setTimeout(() => setN((v) => v + 1), 700);
    return () => clearTimeout(t);
  }, [n, r.hits.length]);
  const rush = r.hits.length > 1;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55" role="dialog" aria-modal="true">
      <div className="max-h-[85dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[22px] bg-[#141210] px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 text-[#f3ede2]">
        <span className="text-xs tracking-[0.3em] text-[#e9c46a]">{r.yutime ? "遊タイム" : rush ? "RUSH" : "大当たり"}</span>
        <b className="figure mt-1 block text-[34px]">
          +{formatNum(r.hits.slice(0, n).reduce((a, h) => a + h.payout, 0))}
          <small className="ml-1 text-sm">コイン</small>
        </b>
        <div className="mt-4">
          {r.hits.slice(0, n).map((h, i) => (
            <div key={i} className={cx("flex items-center justify-between border-t border-white/10 py-2 text-sm", i === n - 1 && "text-[#e9c46a]")}>
              <span>
                {i + 1}. {h.label}
                {h.digit != null && <span className="ml-2 font-mono">{`${h.digit}${h.digit}${h.digit}`}</span>}
              </span>
              <span className="figure">+{formatNum(h.payout)}</span>
            </div>
          ))}
        </div>
        {n >= r.hits.length && (
          <button type="button" onClick={onClose} className="mt-5 h-[52px] w-full rounded-l bg-[#f3ede2] text-[15px] font-semibold text-[#1b1b1d]">
            {r.hits.length > 1 ? `${r.hits.length}連チャン・つづけて打つ` : "つづけて打つ"}
          </button>
        )}
      </div>
    </div>
  );
}
