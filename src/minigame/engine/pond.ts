import { pickWeighted, type Rng } from "./rng";

/*
 * 釣り堀（デザインボード「釣り堀（作り直し案）」FL10・SPEC §12）。
 * 1投の流れ：投げる（自然物）→ 沈めて止める（タナ）→ アタリ → 合わせる。結果はサーバーで決める。
 * 技術の効き：タナと場所が合うと魚がかかりやすい／合わせの時間に入れば釣れる。上乗せの幅は TECH で調整（機械割はあとで合わせる）。
 */

export const SPOTS = [
  { name: "杭", x: 87, y: 165 },
  { name: "岩", x: 297, y: 234 },
  { name: "倒木", x: 84, y: 92 },
  { name: "葦", x: 36, y: 258 },
  { name: "睡蓮", x: 291, y: 152 },
  { name: "橋の影", x: 195, y: 72 },
  { name: "流れ込み", x: 330, y: 66 },
  { name: "浅瀬", x: 346, y: 274 },
  { name: "深み", x: 198, y: 184 },
  { name: "木の根", x: 30, y: 62 },
] as const;
export const DEPTHS = ["表層", "中層", "底"] as const;
export const TIERS = ["小物", "中物", "大物", "主"] as const;
export const TIER_PAY = [25, 100, 500, 5000];
/** 1投の段階の確率（基準）。外れ 64.6%。1投の期待値は 15.5コイン */
const TIER_PROB = [0.3, 0.05, 0.004, 0.0002];
/** 合わせの時間（ミリ秒）。大きい魚ほど短い */
export const HOOK_WINDOW = [600, 450, 300, 200];

/** 技術の効き（調整用の1か所） */
export const TECH = {
  depthMatch: 1.15, // タナが合うと、かかる確率をこの倍に
  depthMiss: 0.85,
  waryAt: 5, // 同じ所に続けて投げると、この投数から警戒
  waryRare: 0.3, // 警戒中は大物・主の確率をこの倍に
  autoHook: 0.7, // 合わせを押さなかったとき（おまかせ）の、釣れる確率
};

export type Fish = { id: number; name: string; tier: number; kind: "root" | "school" | "any"; spot: number | null; school: number | null; depth: number; family: string };

const ROOT_FAMILIES: [string, number, number][] = [
  ["ハゼ", 0, 2],
  ["フナ", 1, 1],
  ["ナマズ", 2, 2],
];
const PREFIX = ["クイ", "イワ", "タオレギ", "アシ", "スイレン", "ハシカゲ", "ナガレ", "アサセ", "フカミ", "キノネ"];
const SCHOOLS = ["ハヤ", "アユ", "ウグイ", "オイカワ"];
const SCHOOL_COLOR = ["", "アカ", "アオ", "キン", "ギン"];
const ANY: [string, number, number][] = [
  ["マゴイ", 1, 1],
  ["ヒゴイ", 1, 0],
  ["ニゴイ", 1, 2],
  ["ライギョ", 2, 0],
  ["アオウオ", 2, 2],
  ["ソウギョ", 2, 1],
  ["ヌシゴイ", 3, 1],
  ["オオナマズ", 3, 2],
  ["カワノヌシ", 3, 2],
  ["マボロシ", 3, 0],
];

/** 60種（根魚30・回遊魚20・どこでも10）。1000種まで増やすときは表を足す */
export const FISH: Fish[] = (() => {
  const out: Fish[] = [];
  SPOTS.forEach((_, s) =>
    ROOT_FAMILIES.forEach(([fam, tier, depth]) => out.push({ id: out.length, name: PREFIX[s] + fam, tier, kind: "root", spot: s, school: null, depth, family: fam + "のなかま" })),
  );
  SCHOOLS.forEach((fam, g) =>
    SCHOOL_COLOR.forEach((c, k) => out.push({ id: out.length, name: c + fam, tier: k < 3 ? 0 : k === 3 ? 1 : 2, kind: "school", spot: null, school: g, depth: 1, family: fam + "のなかま" })),
  );
  ANY.forEach(([name, tier, depth]) => out.push({ id: out.length, name, tier, kind: "any", spot: null, school: null, depth, family: tier === 3 ? "主" : "コイのなかま" }));
  return out;
})();

/** 回遊の群れがいまどこにいるか（時刻から決まる。画面とサーバーで同じ計算） */
export const SCHOOL_PATH = [5, 6, 4, 1, 7, 8, 3, 0, 2, 9];
export const SCHOOL_PERIOD = 25_000;
export function schoolSpots(now: number, t0: number): number[] {
  const step = Math.floor((now - t0) / SCHOOL_PERIOD);
  return SCHOOLS.map((_, g) => SCHOOL_PATH[(step + g * 3) % SCHOOL_PATH.length]);
}
export const SCHOOL_NAMES = SCHOOLS;

export type PondPublic = {
  name: string;
  bait: number;
  busy: boolean;
  t0: number;
  wary: number[];
  pending: { nibbles: number; delay: number } | null;
};
export type PondSecret = { pending: { fish: number; size: number; window: number } | null };
export type PondState = { public: PondPublic; secret: PondSecret };

const POND_NAMES = ["はるの池", "なつの池", "あきの池"];
export function drawPond(slot: number, now: number): PondState {
  return { public: { name: POND_NAMES[(slot - 1) % 3], bait: 0, busy: false, t0: now, wary: SPOTS.map(() => 0), pending: null }, secret: { pending: null } };
}

/** 餌1かごで何投できるか（池の状態＝設定で平均 15.6〜17.6） */
export function basketCasts(setting: number, rng: Rng): number {
  const mean = 15.6 + (setting - 1) * 0.4;
  return Math.floor(mean) + (rng.next() < mean - Math.floor(mean) ? 1 : 0);
}

/** 投げて、止めた深さで、かかるかを決める。かかったら魚と大きさを決めて、アタリの時間割を返す */
export function cast(state: PondState, spot: number, depth: number, rtp: number, now: number, rng: Rng) {
  const p = state.public;
  const schools = schoolSpots(now, p.t0);
  const band = Math.min(2, Math.max(0, Math.floor(depth * 3)));
  const here = FISH.filter((f) => (f.kind === "root" && f.spot === spot) || (f.kind === "school" && schools[f.school!] === spot) || f.kind === "any");
  const depthOk = here.some((f) => f.depth === band && f.kind !== "any");
  const wary = p.wary[spot] >= TECH.waryAt;
  const k = (rtp / 0.9997) * (depthOk ? TECH.depthMatch : TECH.depthMiss);
  const probs = TIER_PROB.map((q, t) => q * k * (wary && t >= 2 ? TECH.waryRare : 1));
  const t = pickWeighted([...probs, Math.max(0, 1 - probs.reduce((a, b) => a + b, 0))], rng);
  const wary2 = p.wary.map((w, i) => (i === spot ? w + 1 : Math.max(0, w - 1)));
  const next: PondState = { public: { ...p, bait: p.bait - 1, busy: p.bait - 1 > 0, wary: wary2, pending: null }, secret: { pending: null } };
  if (t >= TIERS.length) return { bite: false as const, next };
  const pool = here.filter((f) => f.tier === t);
  const fish = pool.length ? pool[pickWeighted(pool.map((f) => (f.depth === band ? 3 : 1)), rng)] : FISH.find((f) => f.kind === "any" && f.tier === t)!;
  const size = Math.round((8 + t * 14 + rng.next() * (10 + t * 20)) * 10) / 10;
  const nibbles = Math.floor(rng.next() * 4);
  const delay = 1200 + Math.floor(rng.next() * 2800);
  next.public.pending = { nibbles, delay };
  next.public.busy = true;
  next.secret.pending = { fish: fish.id, size, window: HOOK_WINDOW[t] };
  return { bite: true as const, next, nibbles, delay };
}

/** 合わせる：本アタリからのずれ（ミリ秒。早いと負）。null はおまかせ（押さなかった） */
export function hook(state: PondState, offset: number | null, rng: Rng) {
  const pend = state.secret.pending;
  const next: PondState = { public: { ...state.public, pending: null, busy: state.public.bait > 0 }, secret: { pending: null } };
  if (!pend) return { ok: false as const, next, reason: "none" as const };
  const fish = FISH[pend.fish];
  const success = offset === null ? rng.next() < TECH.autoHook : offset >= 0 && offset <= pend.window;
  const reason = success ? null : offset === null ? "auto" : offset < 0 ? "early" : "late";
  return { ok: success, next, fish, size: pend.size, payout: success ? TIER_PAY[fish.tier] : 0, reason, window: pend.window };
}
