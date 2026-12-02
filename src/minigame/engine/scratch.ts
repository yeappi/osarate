import { pickWeighted, type Rng } from "./rng";

// スクラッチ（SPEC §12.2）。基準表 [倍率, 確率] の確率を rtp÷基準の機械割 倍して、設定ごとの機械割に合わせる
export type Tier = [mult: number, prob: number];
export const BASE_TIERS: Tier[] = [
  [0.4, 0.4],
  [1, 0.16],
  [2, 0.09],
  [5, 0.036],
  [20, 0.006],
  [100, 0.0012],
  [1000, 0.00006],
];
export const baseRtp = (tiers: Tier[] = BASE_TIERS) => tiers.reduce((a, [m, p]) => a + m * p, 0);

export function tiersFor(rtp: number, tiers: Tier[] = BASE_TIERS): Tier[] {
  const k = rtp / baseRtp(tiers);
  return tiers.map(([m, p]) => [m, p * k]);
}

const KINDS = ["ひまわり", "ほし", "はーと"] as const;
const ICONS = ["🌻", "⭐", "💗", "🍀", "🔔", "💎"];

export type ScratchState = { public: { kind: string; price: number }; secret: Record<string, never> };

export function drawTicket(price: number, rng: Rng): ScratchState {
  return { public: { kind: KINDS[Math.floor(rng.next() * KINDS.length)], price }, secret: {} };
}

/** 1枚削る：当たりの倍率を抽選し、6マスの絵を作る。当たり＝ちょうど1組の3つ揃い、外れ＝3つ揃いなし */
export function playTicket(state: ScratchState, rtp: number, rng: Rng, tiers: Tier[] = BASE_TIERS) {
  const t = tiersFor(rtp, tiers);
  const hitProb = t.reduce((a, [, p]) => a + p, 0);
  const w = [...t.map(([, p]) => p), Math.max(0, 1 - hitProb)];
  const k = pickWeighted(w, rng);
  const mult = k < t.length ? t[k][0] : 0;
  const payout = Math.floor(state.public.price * mult);
  const grid = makeGrid(mult > 0 ? Math.min(k, ICONS.length - 1) : -1, rng);
  return { mult, payout, grid };
}

function makeGrid(win: number, rng: Rng): string[] {
  const cells: number[] = [];
  if (win >= 0) cells.push(win, win, win);
  const others = ICONS.map((_, i) => i).filter((i) => i !== win);
  // 残りは、どの絵も3つにならないように2つまで
  const count = new Map<number, number>();
  while (cells.length < 6) {
    const c = others[Math.floor(rng.next() * others.length)];
    if ((count.get(c) ?? 0) >= 2) continue;
    count.set(c, (count.get(c) ?? 0) + 1);
    cells.push(c);
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.map((c) => ICONS[c]);
}
