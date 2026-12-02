"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMe } from "@/client/queries";
import { formatNum } from "@/domain/format";
import type { PondPublic } from "@/minigame/engine/pond";
import { cashout, firstCoins, lend, play } from "@/minigame/mutations";
import { useMachineBoard, useSpinConfig, type CatsPublic, type ScratchPublic } from "@/minigame/queries";
import { useUnits } from "@/minigame/useUnits";
import { Screen } from "@/shell/Screen";
import { Button, Field, Icon, Loading, Note, Row, Sheet, useAction, useToast } from "@/ui";

type Game = "pond" | "cats" | "scratch";

/** 遊び場（画面案 Y01・Y01f・Y01k）：持ちコイン、台・池・レース・券の一覧。押すとそれぞれの画面 */
export function PlayScreen() {
  const me = useMe();
  const board = useMachineBoard();
  const cfg = useSpinConfig();
  const balls = me.data?.wallet?.balls ?? 0;
  const [sheet, setSheet] = useState<"lend" | "cashout" | null>(null);
  const [first, setFirst] = useState<number | null>(null);
  useEffect(() => {
    void firstCoins(false).then((r) => r?.available && setFirst(r.amount ?? 1000));
  }, []);

  return (
    <Screen title="遊び場">
      <Wallet balls={balls} onLend={() => setSheet("lend")} onCashout={() => setSheet("cashout")} />

      {!board.data ? (
        <Loading error={board.error} />
      ) : (
        board.data.length > 0 && (
          <>
            <Group title="パチンコ・スロット" sub={`1回転 ${cfg.cost}コイン`} />
            {board.data.map((m, i) => (
              <Machine key={m.id} href={`/play/machine/${m.id}`} img={i >= board.data!.length / 2 ? "/machines/front_jug.png" : "/machines/front_umi.png"} name={m.name} action="打つ" />
            ))}
          </>
        )
      )}
      <Units<PondPublic> game="pond" title="釣り堀" sub="自然物に投げて合わせる・根魚と回遊魚" unit="投" img="/machines/front_pond.svg" action="釣る" label={(p) => p.name} />
      <Units<CatsPublic> game="cats" title="猫競馬" sub="猫を選んで走らせる" unit="レース" img="/machines/front_cat.svg" action="走らせる" label={(_, s) => `第${s}レース`} />
      <Units<ScratchPublic> game="scratch" title="スクラッチ" sub="削って当たりを見る" unit="枚" img="/machines/front_scratch.svg" action="削る" label={(p) => `${p.kind}券`} />

      <Note className="mt-3.5">
        台・池・レースはあなたの分だけ。「更新」で何度でも引き直せます。釘や設定、池の状態は見えません。
        <Link href="/play/prizes" className="ml-1 font-semibold text-ink shadow-[inset_0_-1px_0_currentColor]">
          景品交換所
        </Link>
      </Note>

      <LendSheet open={sheet === "lend"} onClose={() => setSheet(null)} rate={cfg.rateIn} />
      <CashoutSheet open={sheet === "cashout"} onClose={() => setSheet(null)} balls={balls} rate={cfg.rateOut} />
      <Sheet open={first !== null} onClose={() => setFirst(null)} title={`はじめての ${formatNum(first ?? 1000)}コイン`}>
        <p className="text-center text-[13px] leading-relaxed text-ink-2">
          遊び場へようこそ。
          <br />
          遊んで、景品交換所で「はじめての一枚」と交換すると、クエスト達成で <b className="text-ink">+700pt</b>
        </p>
        <Button
          size="lg"
          className="mt-5"
          onClick={async () => {
            await firstCoins(true);
            setFirst(null);
          }}
        >
          もらう
        </Button>
      </Sheet>
    </Screen>
  );
}

/** 持ちコイン（画面案 .wallet：墨の面） */
function Wallet({ balls, onLend, onCashout }: { balls: number; onLend: () => void; onCashout: () => void }) {
  const btn = "inline-flex h-[34px] items-center rounded-full px-3.5 text-xs font-semibold shadow-[inset_0_0_0_1px_rgba(255,255,255,.35)] disabled:opacity-40";
  return (
    <div className="flex items-center justify-between rounded-l bg-ink px-5 py-[18px] text-surface">
      <div>
        <span className="text-[11px] tracking-[0.08em] opacity-70">持ちコイン</span>
        <b className="figure block text-[30px] leading-tight">
          {formatNum(balls)}
          <small className="ml-[3px] text-[13px] opacity-80">コイン</small>
        </b>
      </div>
      <div className="flex gap-2">
        <button type="button" className={btn} onClick={onLend}>
          コインを借りる
        </button>
        <button type="button" className={btn} onClick={onCashout} disabled={balls <= 0}>
          精算
        </button>
      </div>
    </div>
  );
}

function Group({ title, sub, left, onRefresh }: { title: string; sub: string; left?: React.ReactNode; onRefresh?: () => void }) {
  return (
    <div className="mb-0.5 mt-3 flex items-baseline justify-between">
      <div>
        <h2 className="font-figure text-[17px] font-semibold tracking-[0.02em]">{title}</h2>
        <span className="block text-[11px] text-ink-3">{sub}</span>
        {left && <span className="mt-0.5 block text-[11px] text-ink-3">{left}</span>}
      </div>
      {onRefresh && (
        <button type="button" onClick={onRefresh} className="inline-flex h-[30px] items-center gap-1.5 rounded-full bg-fill px-3 text-xs font-semibold">
          <Icon name="refresh" size={14} />
          更新
        </button>
      )}
    </div>
  );
}

function Machine({ href, img, name, action }: { href: string; img: string; name: string; action: string }) {
  return (
    <Row
      dense
      href={href}
      className="first:border-t"
      // eslint-disable-next-line @next/next/no-img-element
      lead={<img src={img} alt="" className="h-11 w-[33px] flex-none rounded-[3px] shadow-[0_3px_8px_rgba(43,39,34,.18)] [image-rendering:pixelated]" />}
      title={name}
      trail={
        <Button kind="secondary" size="sm" decor>
          {action}
        </Button>
      }
    />
  );
}

/** 池・レース・券の3つ（自分専用） */
function Units<P>({ game, title, sub, unit, img, action, label }: { game: Game; title: string; sub: string; unit: string; img: string; action: string; label: (p: P, slot: number) => string }) {
  const q = useUnits<P>(game);
  const d = q.data;
  const left =
    d?.cap != null ? (
      <>
        今日のこり <b className="font-figure text-ink">{formatNum(Math.max(0, d.cap - d.used))}</b> / {formatNum(d.cap)}
        {unit}
      </>
    ) : null;
  return (
    <>
      <Group title={title} sub={sub} left={left} onRefresh={() => void play(game, { action: "refresh" })} />
      {!d || d.units.length === 0 ? (
        <p className="py-2.5 text-[11px] text-ink-3">{q.failed ?? "用意しています…"}</p>
      ) : (
        d.units.map((u) => <Machine key={u.slot} href={`/play/${game}/${u.slot}`} img={img} name={label(u.public, u.slot)} action={action} />)
      )}
    </>
  );
}

function LendSheet({ open, onClose, rate }: { open: boolean; onClose: () => void; rate: number }) {
  const me = useMe();
  const points = me.data?.wallet?.points ?? 0;
  const [v, setV] = useState("1000");
  const act = useAction(lend);
  const toast = useToast();
  return (
    <Sheet open={open} onClose={onClose} title="コインを借りる">
      <Field label="使うpt" type="number" min={1} max={points} value={v} onChange={(e) => setV(e.target.value)} hint={`1pt で ${rate}コイン。いまの残高 ${formatNum(points)}pt`} />
      <Button
        size="lg"
        className="mt-5"
        disabled={act.pending || !Number(v)}
        onClick={async () => {
          const r = await act.run({ points: v });
          toast(r?.message ?? "");
          if (r?.ok) onClose();
        }}
      >
        借りる
      </Button>
    </Sheet>
  );
}

function CashoutSheet({ open, onClose, balls, rate }: { open: boolean; onClose: () => void; balls: number; rate: number }) {
  const [v, setV] = useState("");
  const act = useAction(cashout);
  const toast = useToast();
  return (
    <Sheet open={open} onClose={onClose} title="精算する">
      <Field label="コイン" type="number" min={1} max={balls} value={v || String(balls)} onChange={(e) => setV(e.target.value)} hint={`1コインを ${rate}pt にもどします。`} />
      <Button
        size="lg"
        className="mt-5"
        disabled={act.pending}
        onClick={async () => {
          const r = await act.run({ balls: v || balls });
          toast(r?.message ?? "");
          if (r?.ok) onClose();
        }}
      >
        精算する
      </Button>
    </Sheet>
  );
}
