"use client";

import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui";
import { formatNum } from "@/domain/format";
import { DEPTHS, FISH, SCHOOL_NAMES, SPOTS, schoolSpots, type PondPublic } from "./engine/pond";
import { Preparing, useUnits } from "./GamesPanels";
import { play } from "./mutations";
import { usePondDex } from "./queries";

/*
 * 釣り堀（デザインボード Y11〜Y16・D07・D08）
 * 投げる所を押す → 投げる → 針が沈む（止めた深さがタナ。止めなければ底）→ アタリ → 合わせる → 釣れた／バラした
 * 抽選と判定はサーバー。画面は時間割どおりに見せて、押した時刻のずれを送るだけ
 */
type Phase = "idle" | "sink" | "wait" | "bite" | "result";
type Hooked = { ok: boolean; fish?: string; tier?: string; size?: number; payout?: number; reason?: string | null; window?: number; first?: boolean };

export function PondPanel({ coins, slot: initial = 1 }: { coins: number; slot?: number }) {
  const q = useUnits<PondPublic>("pond");
  const [slot, setSlot] = useState(initial);
  const [spot, setSpot] = useState(4);
  const [phase, setPhase] = useState<Phase>("idle");
  const [depth, setDepth] = useState(0);
  const [nibble, setNibble] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [res, setRes] = useState<Hooked | null>(null);
  const [auto, setAuto] = useState(false);
  const [dex, setDex] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const biteAt = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const raf = useRef<number | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => () => (timers.current.forEach(clearTimeout), raf.current && cancelAnimationFrame(raf.current), undefined), []);

  if (q.error) return <Notice>釣り堀は準備中です。</Notice>;
  const unit = q.data?.units.find((u) => u.slot === slot);
  if (!q.data || !unit) return <Preparing label="池を用意しています…" failed={q.failed} retry={q.retry} />;
  const p = unit.public;
  const schools = schoolSpots(now, p.t0);
  const left = (q.data.cap ?? 0) - q.data.used;

  const sendHook = async (offset: number | null) => {
    if (sent.current) return;
    sent.current = true;
    timers.current.forEach(clearTimeout);
    const r = await play("pond", { action: "hook", slot, offset });
    setRes(r.ok ? (r.result as Hooked) : { ok: false, reason: r.message ?? "error" });
    setPhase("result");
  };

  const startSink = () => {
    setMsg(null);
    setPhase("sink");
    setDepth(0);
    const t0 = performance.now();
    const step = () => {
      const d = Math.min(1, (performance.now() - t0) / 2600);
      setDepth(d);
      if (d >= 1) return stop(1);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const stop = async (d: number) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    setDepth(d);
    setPhase("wait");
    const r = await play("pond", { action: "cast", slot, spot, depth: d });
    if (!r.ok) {
      setMsg(r.message ?? "投げられませんでした");
      return setPhase("idle");
    }
    const c = r.result as { bite: boolean; nibbles?: number; delay?: number };
    if (!c.bite) {
      setMsg("アタリがありませんでした。場所かタナを変えてみよう");
      return setPhase("idle");
    }
    sent.current = false;
    setNibble(0);
    const delay = c.delay ?? 2000;
    for (let i = 1; i <= (c.nibbles ?? 0); i++) timers.current.push(setTimeout(() => setNibble(i), (delay * i) / ((c.nibbles ?? 0) + 1)));
    timers.current.push(
      setTimeout(() => {
        biteAt.current = performance.now();
        setPhase("bite");
        if (auto) void sendHook(null);
      }, delay),
    );
    // 本アタリのあと、押さなければ遅すぎ
    timers.current.push(setTimeout(() => void sendHook(auto ? null : 9999), delay + 1600));
  };

  const pressHook = () => {
    if (phase === "wait") return void sendHook(-300); // 前アタリで合わせた＝早い
    if (phase === "bite" && biteAt.current) void sendHook(Math.round(performance.now() - biteAt.current));
  };

  const buyBait = async () => {
    setMsg(null);
    const r = await play("pond", { action: "bait", slot });
    if (!r.ok) setMsg(r.message ?? "餌を入れられませんでした");
  };

  return (
    <div>
      <div className="mb-3 grid grid-cols-3 rounded-m bg-fill p-1">
        {[1, 2, 3].map((s) => {
          const name = q.data!.units.find((u) => u.slot === s)?.public.name ?? `${s}`;
          return (
            <button key={s} type="button" disabled={phase !== "idle" && phase !== "result"} onClick={() => (setSlot(s), setPhase("idle"), setRes(null))} className={`h-9 rounded-[8px] text-[13px] ${slot === s ? "bg-surface font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08)]" : "text-sub"}`}>
              {name}
            </button>
          );
        })}
      </div>

      <div className="mb-2 flex items-center gap-2 text-xs text-sub">
        <span className="rounded-full bg-fill px-2.5 py-1">餌 {p.bait}投</span>
        <span className="rounded-full bg-fill px-2.5 py-1">今日のこり {formatNum(Math.max(0, left))}投</span>
        <button type="button" className="ml-auto text-xs text-ink underline underline-offset-4" onClick={() => setDex(true)}>
          図鑑
        </button>
      </div>

      {/* 斜め上から見た池（ドット絵）。自然物の上を押して投げる場所を選ぶ */}
      <div className="relative -mx-5 overflow-hidden" style={{ aspectRatio: "390 / 360" }} onClick={() => (phase === "wait" || phase === "bite") && pressHook()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pond/pond_base.png" alt="斜め上から見た池" className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />
        {SPOTS.map((s, i) => (
          <button
            key={s.name}
            type="button"
            disabled={phase !== "idle" && phase !== "result"}
            onClick={(e) => (e.stopPropagation(), setSpot(i), setPhase("idle"), setRes(null))}
            className={`absolute h-11 w-14 -translate-x-1/2 -translate-y-1/2 rounded-[50%] ${spot === i ? "border-2 border-dashed border-white shadow-[0_0_0_2px_rgba(0,0,0,0.2)]" : ""}`}
            style={{ left: `${(s.x / 390) * 100}%`, top: `${(s.y / 360) * 100}%` }}
            aria-label={s.name}
          />
        ))}
        {schools.map((sp, g) => (
          <span
            key={g}
            className="pointer-events-none absolute -translate-x-1/2 rounded-full bg-[#1f3c4a]/80 px-2 py-0.5 text-[10px] text-white"
            style={{ left: `${(SPOTS[sp].x / 390) * 100}%`, top: `calc(${(SPOTS[sp].y / 360) * 100}% + ${14 + g * 4}px)` }}
          >
            回遊 {SCHOOL_NAMES[g]}
          </span>
        ))}
        {(phase === "wait" || phase === "bite") && (
          <span
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xl transition-transform ${phase === "bite" ? "translate-y-1 scale-75" : nibble % 2 ? "-translate-y-[60%]" : ""}`}
            style={{ left: `${(SPOTS[spot].x / 390) * 100}%`, top: `${(SPOTS[spot].y / 360) * 100}%` }}
          >
            {phase === "bite" ? "💦" : "🔴"}
          </span>
        )}
        {phase === "bite" && <span className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-ink px-4 py-1.5 text-[15px] font-bold text-white">本アタリ！</span>}
        {phase === "wait" && nibble > 0 && <span className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-xs">前アタリ…</span>}
      </div>

      <div className="mt-3">
        {phase === "idle" || phase === "result" ? (
          <>
            {res && (
              <div className={`mb-3 rounded-l px-4 py-3.5 text-center ${res.ok ? "bg-tile" : "bg-fill"}`}>
                {res.ok ? (
                  <>
                    <span className="text-[11px] text-ink-3">{res.tier}</span>
                    <b className="figure block text-[22px]">{res.fish}</b>
                    <span className="text-[13px] text-sub">
                      {res.size}cm ・ <b className="text-ink">+{formatNum(res.payout ?? 0)}コイン</b>
                    </span>
                    {res.first && <span className="mt-1.5 block text-xs font-semibold text-mint">はじめて釣った魚！図鑑に載りました</span>}
                  </>
                ) : (
                  <>
                    <b className="figure block text-lg">バラした</b>
                    <span className="text-[13px] text-sub">
                      {res.reason === "early" ? "合わせが早かった。ぐっと沈んでから押そう" : res.reason === "late" ? `合わせが遅かった（合う時間は ${res.window ?? ""}ミリ秒）` : res.reason === "auto" ? "おまかせで、外れました" : res.reason}
                    </span>
                  </>
                )}
              </div>
            )}
            <div className="mb-3 flex items-baseline justify-between">
              <b className="text-base">{SPOTS[spot].name}のきわ</b>
              <span className="text-xs text-ink-3">{schools.includes(spot) ? "いま回遊の群れが来ています" : "根魚が居つく所"}</span>
            </div>
            {msg && (
              <div className="mb-3">
                <Notice>{msg}</Notice>
              </div>
            )}
            {p.bait > 0 ? (
              <div className="flex gap-2.5">
                <button type="button" className="btn-big flex-1" onClick={startSink} disabled={left <= 0}>
                  ここに投げる
                </button>
                <button type="button" onClick={() => setAuto((v) => !v)} aria-pressed={auto} className={`flex h-[52px] w-24 flex-col items-center justify-center rounded-l text-[11px] ${auto ? "bg-ink text-white" : "bg-fill text-sub"}`}>
                  <b className="text-[13px]">おまかせ</b>
                  {auto ? "入" : "切"}
                </button>
              </div>
            ) : (
              <button type="button" className="btn-big" onClick={buyBait} disabled={coins < 250}>
                {coins < 250 ? "コインが足りません" : "餌を入れる・250コイン"}
              </button>
            )}
            <p className="fnote mt-2">場所とタナ（止める深さ）が魚の好みに合うと、かかりやすくなります。同じ所に投げ続けると魚が警戒します。回遊の群れは池を回っています。</p>
          </>
        ) : phase === "sink" ? (
          <>
            <div className="flex items-stretch gap-3">
              <div className="relative h-28 w-8 overflow-hidden rounded-m bg-[linear-gradient(#7fb6b8,#457f90_45%,#336577)]">
                <i className="absolute inset-x-0 top-0 block bg-white/35" style={{ height: `${depth * 100}%` }} />
                <i className="absolute inset-x-1 h-1 rounded bg-[#e8c25a]" style={{ top: `calc(${depth * 100}% - 2px)` }} />
              </div>
              <div className="flex flex-1 flex-col justify-between py-1 text-xs text-sub">
                {DEPTHS.map((d, i) => (
                  <span key={d} className={Math.min(2, Math.floor(depth * 3)) === i ? "font-semibold text-ink" : ""}>
                    {d}
                  </span>
                ))}
              </div>
              <div className="figure self-center text-2xl">{(depth * 2.8).toFixed(1)}m</div>
            </div>
            <button type="button" className="btn-big mt-3" onClick={() => stop(depth)}>
              止める
            </button>
            <p className="fnote mt-2">止めなければ底まで落ちます。止めた深さにいる魚だけが寄ってきます。</p>
          </>
        ) : (
          <>
            <button type="button" className={`btn-big ${phase === "bite" ? "" : "bg-fill text-ink"}`} onClick={pressHook}>
              合わせる
            </button>
            <p className="fnote mt-2">ウキが小さく動くのは前アタリ。ぐっと沈みきる一瞬に合わせます。大きい魚ほど、合う時間は短くなります。</p>
          </>
        )}
      </div>

      {dex && <PondDex onClose={() => setDex(false)} />}
    </div>
  );
}

function PondDex({ onClose }: { onClose: () => void }) {
  const q = usePondDex();
  const got = new Map((q.data ?? []).map((d) => [d.species, d]));
  const fams = [...new Set(FISH.map((f) => f.family))];
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-bg px-5 pb-10 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="figure text-xl">釣り堀の図鑑</h2>
        <button type="button" className="btn-pill" onClick={onClose}>
          とじる
        </button>
      </div>
      <p className="mb-4 text-sm text-sub">
        <b className="figure mr-1 text-lg text-ink">{got.size}</b>/ {FISH.length} 種
      </p>
      {fams.map((fam) => {
        const list = FISH.filter((f) => f.family === fam);
        return (
          <section key={fam} className="mb-5">
            <div className="mb-2 flex items-baseline justify-between">
              <b className="text-sm">{fam}</b>
              <span className="text-xs text-ink-3">
                {list.filter((f) => got.has(f.id)).length} / {list.length}
              </span>
            </div>
            <ul className="grid grid-cols-5 gap-1.5">
              {list.map((f) => {
                const g = got.get(f.id);
                return (
                  <li key={f.id} className={`flex aspect-square flex-col items-center justify-center rounded-m p-1 text-center ${g ? "bg-tile" : "bg-fill"}`} title={g ? `${f.name}・${g.count}匹・最大${g.max}cm` : "？"}>
                    <span className="text-lg">{g ? "🐟" : "？"}</span>
                    <span className="mt-0.5 w-full truncate text-[9px] text-sub">{g ? f.name : ""}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <p className="fnote">釣った種類は、いちばん大きい大きさと数を覚えています。</p>
    </div>
  );
}
