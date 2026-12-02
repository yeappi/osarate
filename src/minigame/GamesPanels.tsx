"use client";

import { useEffect, useState } from "react";
import { Notice } from "@/components/ui";
import { formatNum } from "@/domain/format";
import { play } from "./mutations";
import { usePlayUnits, type CatsPublic, type ScratchPublic } from "./queries";

// 猫競馬（画面案 Y06・Y09）とスクラッチ（Y07）。シートの中に出す。抽選はサーバー

export function useUnits<P>(game: "cats" | "scratch" | "pond") {
  const q = usePlayUnits<P>(game);
  const [tried, setTried] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  // まだない・日付が変わった → 引き直す（同じ日に何度も失敗し続けないよう、自動は1日1回まで。あとは「もう一度」）
  useEffect(() => {
    if (!q.data || tried === `${q.data.today}:${nonce}`) return;
    if (q.data.units.length < 3 || q.data.units.some((u) => !u.fresh)) {
      setTried(`${q.data.today}:${nonce}`);
      setFailed(null);
      void play(game, { action: "refresh" }).then((r) => !r.ok && setFailed(r.message ?? "用意できませんでした"));
    }
  }, [q.data, game, tried, nonce]);
  return { ...q, failed, retry: () => setNonce((n) => n + 1) };
}

/** 台を用意しているあいだ。失敗したら理由と「もう一度」を出す */
export function Preparing({ label, failed, retry }: { label: string; failed: string | null; retry: () => void }) {
  if (!failed) return <p className="py-8 text-center text-sm text-sub">{label}</p>;
  return (
    <div className="py-4">
      <Notice>{failed}</Notice>
      <button type="button" className="btn-sub mt-3" onClick={retry}>
        もう一度
      </button>
    </div>
  );
}

function Tabs({ n, value, onChange, label }: { n: number; value: number; onChange: (v: number) => void; label: (i: number) => string }) {
  return (
    <div className="mb-4 grid grid-cols-3 rounded-m bg-fill p-1">
      {Array.from({ length: n }, (_, i) => i + 1).map((s) => (
        <button key={s} type="button" onClick={() => onChange(s)} className={`h-9 rounded-[8px] text-[13px] ${value === s ? "bg-surface font-semibold shadow-[0_1px_3px_rgba(0,0,0,0.08)]" : "text-sub"}`}>
          {label(s)}
        </button>
      ))}
    </div>
  );
}

export function CatsPanel({ coins, slot: initial = 1 }: { coins: number; slot?: number }) {
  const q = useUnits<CatsPublic>("cats");
  const [slot, setSlot] = useState(initial);
  const [pick, setPick] = useState<number | null>(null);
  const [bet, setBet] = useState(250);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{ order: number[]; winner: number; payout: number; cats: string[]; pick: number; bet: number } | null>(null);

  if (q.error) return <Notice>猫競馬は準備中です。</Notice>;
  const unit = q.data?.units.find((u) => u.slot === slot);
  if (!q.data || !unit) return <Preparing label="出走表を用意しています…" failed={q.failed} retry={q.retry} />;
  const cats = unit.public.cats;
  const left = (q.data.cap ?? 0) - q.data.used;

  const run = async () => {
    if (pick === null) return;
    setBusy(true);
    setMsg(null);
    const r = await play("cats", { action: "play", slot, pick, bet });
    setBusy(false);
    if (!r.ok) return setMsg(r.message ?? "走らせられませんでした");
    setResult(r.result as never);
    setPick(null);
  };

  if (result) {
    const won = result.payout > 0;
    return (
      <div className="text-center">
        <span className="text-xs tracking-[0.2em] text-ink-3">{won ? "1着" : "外れ"}</span>
        <b className="figure mt-1 block text-[26px]">1着 {result.cats[result.winner]}</b>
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
        <ol className="mt-4 text-left">
          {result.order.map((c, i) => (
            <li key={c} className={`flex items-center gap-3 border-b border-line py-2 text-sm ${c === result.pick ? "font-semibold" : ""}`}>
              <i className="figure w-6 text-center not-italic">{i + 1}</i>
              <span className="flex-1">{result.cats[c]}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn-big mt-5" onClick={() => setResult(null)}>
          もう1レース
        </button>
      </div>
    );
  }

  return (
    <div>
      <Tabs n={3} value={slot} onChange={(s) => (setSlot(s), setPick(null))} label={(s) => `${s}レース`} />
      <p className="mb-2 text-xs text-ink-3">今日のこり {formatNum(Math.max(0, left))} / {formatNum(q.data.cap ?? 0)} レース</p>
      <ul>
        {cats.map((c, i) => (
          <li key={c.name}>
            <button
              type="button"
              onClick={() => setPick(i)}
              aria-pressed={pick === i}
              className={`flex w-full items-center gap-3 border-b border-line py-3 text-left ${pick === i ? "-mx-5 w-[calc(100%+40px)] bg-fill px-5" : ""}`}
            >
              <span className="figure w-6 text-center text-sm text-ink-3">{i + 1}</span>
              <b className="flex-1 text-[15px] font-semibold">{c.name}</b>
              <span className="text-xs text-ink-3">{c.mood}</span>
              <span className="figure w-14 text-right text-[15px]">×{c.odds.toFixed(1)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-2">
        {[250, 500, 1000].map((b) => (
          <button key={b} type="button" onClick={() => setBet(b)} disabled={coins < b} className={`h-9 flex-1 rounded-full text-[13px] disabled:opacity-40 ${bet === b ? "bg-primary text-on-primary" : "bg-fill text-sub"}`}>
            {formatNum(b)}
          </button>
        ))}
      </div>
      {msg && (
        <div className="mt-3">
          <Notice kind="error">{msg}</Notice>
        </div>
      )}
      <button type="button" className="btn-big mt-4" disabled={pick === null || busy || coins < bet || left <= 0} onClick={run}>
        {pick === null ? "猫を選んでください" : coins < bet ? "コインが足りません" : `${cats[pick].name}に ${formatNum(bet)}コインで走らせる`}
      </button>
    </div>
  );
}

export function ScratchPanel({ coins, slot: initial = 1 }: { coins: number; slot?: number }) {
  const q = useUnits<ScratchPublic>("scratch");
  const [slot, setSlot] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{ grid: string[]; mult: number; payout: number } | null>(null);

  if (q.error) return <Notice>スクラッチは準備中です。</Notice>;
  const unit = q.data?.units.find((u) => u.slot === slot);
  if (!q.data || !unit) return <Preparing label="券を用意しています…" failed={q.failed} retry={q.retry} />;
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
    <div>
      <Tabs n={3} value={slot} onChange={(s) => (setSlot(s), setResult(null))} label={(s) => `${s}枚目`} />
      <div className="rounded-l bg-tile p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <b className="figure text-lg">{unit.public.kind}のスクラッチ</b>
          <span className="text-xs text-ink-3">{formatNum(price)}コイン</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={`grid aspect-square place-items-center rounded-m text-3xl ${result ? "bg-surface" : "bg-[repeating-linear-gradient(45deg,#c9c9cf_0_6px,#d6d6db_6px_12px)]"}`}>
              {result?.grid[i]}
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-[12px] text-sub">同じ絵が3つそろうと当たり</p>
      </div>
      {result && (
        <p className="mt-4 text-center">
          {result.payout > 0 ? (
            <b className="figure text-2xl">
              当たり +{formatNum(result.payout)}
              <small className="ml-0.5 text-sm">コイン</small>
            </b>
          ) : (
            <span className="text-sm text-sub">はずれ</span>
          )}
        </p>
      )}
      {msg && (
        <div className="mt-3">
          <Notice kind="error">{msg}</Notice>
        </div>
      )}
      <p className="mt-3 text-center text-xs text-ink-3">今日のこり {formatNum(Math.max(0, left))} / {formatNum(q.data.cap ?? 0)} 枚</p>
      <button type="button" className="btn-big mt-3" disabled={busy || coins < price || left <= 0} onClick={result ? () => setResult(null) : scratch}>
        {result ? "つぎの券へ" : coins < price ? "コインが足りません" : `${formatNum(price)}コインで削る`}
      </button>
    </div>
  );
}
