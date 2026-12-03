// パチンコ（pachilife の js/engine/pachinko.js と specs.js の「海の話 99」を移したもの）。
// スペック＝状態（modes）と振り分け（routes）の状態機械。数値は pachilife と同じ（変えるときは両方そろえる）
import type { Rng } from "./rng";

type Mode = { label: string; prob: number; spins?: number; zanho?: number; onHit: string; onEnd?: string; rush?: boolean };
type Row = { w: number; rounds?: number; payout?: number; zugara?: number | "odd" | "even"; to: string; label: string };
export type PachiSpec = {
  id: string;
  name: string;
  count: number;
  attacker: number;
  yutime: { at: number; to: string };
  modes: Record<string, Mode>;
  routes: Record<string, Row[]>;
  /** 通常時1回転あたりの払い出しの期待値（玉）。機械割から1回転の値段を決めるのに使う。テストで確かめる */
  evPerSpin: number;
};

// 99：ST30回(1/43.7)＋遊タイム(低確率299回で発動・379回)。10Rの3%は「ゾーン極」(ST30＋時短298)
export const UMI99: PachiSpec = {
  id: "umi99",
  name: "海の話 99",
  count: 9,
  attacker: 12,
  yutime: { at: 299, to: "yu" },
  modes: {
    normal: { label: "通常", prob: 1 / 99.9, onHit: "hit" },
    st: { label: "ST", spins: 30, prob: 1 / 43.7, onHit: "hit", rush: true },
    zoneS: { label: "ゾーン極", spins: 30, prob: 1 / 43.7, onHit: "hit", onEnd: "toZoneJ", rush: true },
    zoneJ: { label: "ゾーン極", spins: 298, prob: 1 / 99.9, onHit: "hit", rush: true },
    yu: { label: "遊タイム", spins: 379, prob: 1 / 43.7, onHit: "hit" },
  },
  routes: {
    hit: [
      { w: 3, rounds: 10, zugara: 7, to: "zoneS", label: "10R ゾーン極" },
      { w: 48.5, rounds: 10, zugara: "odd", to: "st", label: "10R確変" },
      { w: 48.5, rounds: 3, zugara: "even", to: "st", label: "3R確変" },
    ],
    toZoneJ: [{ w: 1, payout: 0, to: "zoneJ", label: "時短298回" }],
  },
  evPerSpin: 15.5,
};

const pick = <T extends { w: number }>(rows: T[], rng: Rng): T => {
  const tot = rows.reduce((a, r) => a + r.w, 0);
  let n = rng.next() * tot;
  for (const r of rows) if ((n -= r.w) < 0) return r;
  return rows[rows.length - 1];
};
const geom = (p: number, rng: Rng) => (p >= 1 ? 1 : Math.max(1, Math.ceil(Math.log(1 - rng.next()) / Math.log(1 - p))));
const payoutOf = (spec: PachiSpec, r: Row) => (r.payout != null ? r.payout : (r.rounds ?? 0) * spec.count * spec.attacker);
const digitOf = (z: Row["zugara"], rng: Rng) => {
  const from = (a: number[]) => a[Math.floor(rng.next() * a.length)];
  if (z === "odd") return from([1, 3, 5, 7, 9]);
  if (z === "even") return from([2, 4, 6, 8]);
  return typeof z === "number" ? z : 1 + Math.floor(rng.next() * 9);
};

export type ChainHit = { label: string; payout: number; digit: number | null; rush: boolean };
export type Chain = { hits: ChainHit[]; total: number; spins: number };

/** 当たり消化：電サポの状態が終わって通常に戻るまで（pachilife の runChain と同じ分布） */
export function runChain(spec: PachiSpec, entry: { route: string } | { state: string }, rng: Rng): Chain {
  const hits: ChainHit[] = [];
  let total = 0, spins = 0, state: string;
  const apply = (r: Row, from: string | null) => {
    const pay = payoutOf(spec, r);
    if (pay > 0) {
      total += pay;
      hits.push({ label: r.label, payout: pay, digit: digitOf(r.zugara, rng), rush: !!(from && spec.modes[from]?.rush) });
    }
    return r.to;
  };
  state = "route" in entry ? apply(pick(spec.routes[entry.route], rng), null) : entry.state;
  for (let guard = 0; state !== "normal" && guard < 10000; guard++) {
    const md = spec.modes[state];
    const limit = md.spins ?? Infinity, zan = md.zanho ?? 0;
    const n = geom(md.prob, rng);
    if (n <= limit) {
      spins += n;
      state = apply(pick(spec.routes[md.onHit], rng), state);
      continue;
    }
    spins += limit;
    let got: string | null = null;
    for (let i = 1; i <= zan && !got; i++) {
      spins++;
      if (rng.next() < md.prob) got = apply(pick(spec.routes[md.onHit], rng), state);
    }
    if (got) {
      state = got;
      continue;
    }
    state = md.onEnd ? apply(pick(spec.routes[md.onEnd], rng), state) : "normal";
  }
  return { hits, total, spins };
}

export type PachiPublic = { name: string; model: string; sinceHit: number; hitsToday: number };
/** secret.carry：1000円分で回しきれなかった端数（コイン）。次の1000円分に足す */
export type PachiState = { public: PachiPublic; secret: { carry?: number } };

export function drawMachine(slot: number): PachiState {
  return { public: { name: `${slot}番台`, model: UMI99.name, sinceHit: 0, hitsToday: 0 }, secret: {} };
}

/** 1回転の値段（コイン）。機械割 rtp のとき、1回転の払い出しの期待値 ÷ rtp */
export const spinCost = (rtp: number, spec = UMI99) => spec.evPerSpin / rtp;

/**
 * 通常時を最大 n 回転まわす。当たったらそこで止めて、当たりの消化まで済ませる。
 * 遊タイム：当たりから yutime.at 回転はまると、遊タイムに入る（その回転で止める）
 */
export function spinNormal(st: PachiState, n: number, rng: Rng, spec = UMI99) {
  let since = st.public.sinceHit, used = 0;
  let chain: Chain | null = null, yutime = false;
  while (used < n) {
    used++;
    since++;
    if (rng.next() < spec.modes.normal.prob) {
      chain = runChain(spec, { route: spec.modes.normal.onHit }, rng);
      break;
    }
    if (since >= spec.yutime.at) {
      yutime = true;
      chain = runChain(spec, { state: spec.yutime.to }, rng);
      break;
    }
  }
  const next: PachiState = { public: { ...st.public, sinceHit: chain ? 0 : since, hitsToday: st.public.hitsToday + (chain?.hits.length ?? 0) }, secret: st.secret ?? {} };
  return { used, chain, yutime, next, payout: chain?.total ?? 0 };
}

export type PachiSegment = { used: number; hits: ChainHit[]; total: number; yutime: boolean };

/**
 * 1000円分ずつの抽選（SPEC §19-53）。n 回転をまとめて抽選する。
 * 当たったら消化までまとめて、残りの回転はそのまま続ける（持ち玉で打ち続けるのと同じ）。
 * segments：外れの回転＋（あれば）当たり、を1区切りとして順に並べたもの
 */
export function spinBatch(st: PachiState, n: number, rng: Rng, spec = UMI99) {
  const segments: PachiSegment[] = [];
  let cur = st, left = n, payout = 0;
  while (left > 0) {
    const r = spinNormal(cur, left, rng, spec);
    segments.push({ used: r.used, hits: r.chain?.hits ?? [], total: r.payout, yutime: r.yutime });
    payout += r.payout;
    left -= r.used;
    cur = r.next;
  }
  return { segments, payout, next: cur };
}
