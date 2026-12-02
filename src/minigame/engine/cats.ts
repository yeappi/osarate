import { pickWeighted, type Rng } from "./rng";

// 猫競馬（SPEC §12.2）。6匹の勝つ確率からオッズ（小数1桁）を出し、どの猫でも機械割が同じになるようにする

export const CAT_NAMES = ["もち", "きなこ", "ごま", "みるく", "こむぎ", "あずき"] as const;
const BASE = [0.36, 0.24, 0.16, 0.12, 0.08, 0.04];
const MOODS = ["ごきげん", "ふつう", "ねむそう"] as const;

export type CatsState = {
  public: { cats: { name: string; odds: number; mood: string }[] };
  secret: { probs: number[] };
};

/** オッズを ±0.1 で選び直して、機械割（1÷Σ1/オッズ）が rtp に最も近い組にする。確率はオッズから戻す */
export function fitOdds(rtp: number, probs: number[]): { odds: number[]; probs: number[] } {
  const base = probs.map((p) => Math.round((rtp / p) * 10) / 10);
  let best = { odds: base, err: Infinity };
  const steps = [-0.1, 0, 0.1];
  const rec = (i: number, cur: number[]) => {
    if (i === base.length) {
      const inv = cur.reduce((a, o) => a + 1 / o, 0);
      const err = Math.abs(1 / inv - rtp);
      if (err < best.err) best = { odds: [...cur], err };
      return;
    }
    for (const s of steps) rec(i + 1, [...cur, Math.round((base[i] + s) * 10) / 10]);
  };
  rec(0, []);
  const inv = best.odds.reduce((a, o) => a + 1 / o, 0);
  return { odds: best.odds, probs: best.odds.map((o) => 1 / o / inv) };
}

/** 1レース分を引く（引き直したとき・日付が変わったとき） */
export function drawRace(rtp: number, rng: Rng): CatsState {
  const order = CAT_NAMES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const probs = order.map((k) => BASE[k]);
  const fit = fitOdds(rtp, probs);
  return {
    // 調子はオッズの順（低い2匹＝ごきげん、高い2匹＝ねむそう）。オッズ以上のことは教えない
    public: {
      cats: CAT_NAMES.map((name, i) => {
        const rank = fit.odds.filter((o) => o < fit.odds[i]).length;
        return { name, odds: fit.odds[i], mood: MOODS[rank < 2 ? 0 : rank < 4 ? 1 : 2] };
      }),
    },
    secret: { probs: fit.probs },
  };
}

/** 走らせる：勝つ確率で1位から順に抽選。賭けた猫が1着なら 賭け額×オッズ（切り捨て） */
export function runRace(state: CatsState, pick: number, bet: number, rng: Rng) {
  const left = state.secret.probs.map((p, i) => ({ p, i }));
  const order: number[] = [];
  while (left.length) {
    const k = pickWeighted(
      left.map((x) => x.p),
      rng,
    );
    order.push(left[k].i);
    left.splice(k, 1);
  }
  const winner = order[0];
  const payout = winner === pick ? Math.floor(bet * state.public.cats[pick].odds) : 0;
  return { order, winner, payout };
}
