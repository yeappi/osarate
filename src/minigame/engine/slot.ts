// スロット（pachilife の js/engine/slot.js と specs.js の「マイジャグル」系 myjug5 を移したもの）。数値は pachilife と同じ
import type { Rng } from "./rng";

type Role = { id: string; label: string; den: number | number[]; pay?: number; capture?: boolean; bonus?: "BIG" | "REG" };
export type SlotSpec = {
  name: string;
  betPerGame: number;
  captureRate: number;
  bonuses: Record<"BIG" | "REG", { net: number; gross: number; games: number; bet: number }>;
  normalRoles: Role[];
  oneBetRoles: Role[];
};

export const MYJUG: SlotSpec = {
  name: "マイジャグルⅥ",
  betPerGame: 3,
  captureRate: 0.3, // チェリー・ベル・ピエロ・1枚役を拾える割合
  // 2枚掛けで消化：BIG 20G×14枚＝280枚（純増240）、REG 10Gで116枚（純増96）
  bonuses: { BIG: { net: 240, gross: 280, games: 20, bet: 2 }, REG: { net: 96, gross: 116, games: 10, bet: 2 } },
  normalRoles: [
    { id: "replay", label: "リプレイ", den: 7.298, pay: 3 },
    { id: "grape", label: "ぶどう", den: [5.9, 5.88, 5.82, 5.81, 5.79, 5.69], pay: 8 },
    { id: "cherry", label: "チェリー", den: [38.43, 38.29, 37.04, 35.89, 35.82, 35.79], pay: 2, capture: true },
    { id: "piero", label: "ピエロ", den: [1025.98, 1020.75, 1017.28, 1055.21, 1016.94, 1036.26], pay: 10, capture: true },
    { id: "bell", label: "ベル", den: [1022.83, 1037.33, 1024.93, 1015.91, 1033.4, 1014.53], pay: 14, capture: true },
    { id: "soloBig", label: "単独BIG", den: [410.28, 408.72, 413.62, 379.31, 348.71, 345.22], bonus: "BIG" },
    { id: "soloReg", label: "単独REG", den: [652.73, 607.65, 500.25, 411.91, 397.19, 333.81], bonus: "REG" },
    { id: "cmnChBig", label: "共通チェリー+BIG", den: [1418.43, 1406.46, 1393.39, 1297.56, 1210.64, 1165.49], bonus: "BIG", pay: 2, capture: true },
    { id: "cmnChReg", label: "共通チェリー+REG", den: [1091.69, 1094.48, 1046.38, 1026.68, 888.35, 759.1], bonus: "REG", pay: 2, capture: true },
    { id: "chABig", label: "単独チェリーA+BIG", den: [7672.56, 7317.0, 8310.17, 7228.84, 7352.87, 7407.33], bonus: "BIG", pay: 2, capture: true },
    { id: "chBBig", label: "単独チェリーB+BIG", den: [7444.09, 7142.79, 7518.72, 6818.11, 7936.43, 7499.93], bonus: "BIG", pay: 2, capture: true },
    { id: "oneBig", label: "1枚役+BIG", den: [32257.74, 30302.73, 34482.41, 34482.41, 31914.57, 30302.73], bonus: "BIG", pay: 1, capture: true },
    { id: "oneMidChBig", label: "1枚役+中段チェリー+BIG", den: [15305.97, 17543.68, 15384.46, 17142.69, 14285.57, 17856.96], bonus: "BIG", pay: 1, capture: true },
    { id: "oneChABig", label: "1枚役+単独チェリーA+BIG", den: [16948.98, 16759.61, 16304.18, 14925.22, 19108.09, 19736.64], bonus: "BIG", pay: 1, capture: true },
    { id: "oneChBBig", label: "1枚役+単独チェリーB+BIG", den: [11764.59, 10489.41, 12048.07, 11029.3, 12552.18, 11193.92], bonus: "BIG", pay: 1, capture: true },
  ],
  // ペカ後の1枚掛け消化（全設定共通）。どれも成立しないゲームでボーナスが揃う
  oneBetRoles: [
    { id: "grape", label: "ぶどう", den: 10.3, pay: 8 },
    { id: "replay", label: "リプレイ", den: 7.298, pay: 1 },
  ],
};

const denOf = (r: Role, setting: number) => (Array.isArray(r.den) ? r.den[setting - 1] : r.den);

function roll(roles: Role[], setting: number, rng: Rng): Role | null {
  let x = rng.next();
  for (const r of roles) if ((x -= 1 / denOf(r, setting)) < 0) return r;
  return null;
}

/** 設定ごとの機械割（解析） */
export function slotRates(spec = MYJUG): number[] {
  let pRole = 0, ePay = 0;
  for (const r of spec.oneBetRoles) {
    pRole += 1 / denOf(r, 1);
    ePay += ((r.pay ?? 0) * (r.capture ? spec.captureRate : 1)) / denOf(r, 1);
  }
  const alignGames = 1 / (1 - pRole), alignPay = (alignGames - 1) * (pRole ? ePay / pRole : 0);
  return [1, 2, 3, 4, 5, 6].map((s) => {
    let IN = spec.betPerGame, OUT = 0;
    for (const r of spec.normalRoles) {
      const p = 1 / denOf(r, s);
      OUT += p * (r.pay ?? 0) * (r.capture ? spec.captureRate : 1);
      if (r.bonus) {
        IN += p * alignGames;
        OUT += p * (alignPay + spec.bonuses[r.bonus].net);
      }
    }
    return OUT / IN;
  });
}

export type SlotPublic = { name: string; model: string; games: number; big: number; reg: number; sinceBonus: number };
export type SlotState = { public: SlotPublic; secret: Record<string, never> };

export function drawSlot(slot: number): SlotState {
  return { public: { name: `${slot + 3}番台`, model: MYJUG.name, games: 0, big: 0, reg: 0, sinceBonus: 0 }, secret: {} };
}

/**
 * 1ゲーム。ボーナスが成立したら、1枚掛けで揃えるところとボーナスの消化まで済ませる。
 * stake：3枚＋揃えるまでの1枚掛け、payout：小役＋1枚掛け中の小役＋ボーナスの純増
 */
export function playSlot(st: SlotState, setting: number, rng: Rng, spec = MYJUG) {
  const role = roll(spec.normalRoles, setting, rng);
  let pay = role?.pay ?? 0;
  if (pay && role?.capture && rng.next() >= spec.captureRate) pay = 0;
  let stake = spec.betPerGame, payout = pay, align = 0;
  const bonus = role?.bonus ?? null;
  if (bonus) {
    for (;;) {
      align++;
      const r = roll(spec.oneBetRoles, 1, rng);
      if (!r || align > 200) break;
      payout += r.pay ?? 0;
    }
    stake += align;
    payout += spec.bonuses[bonus].net;
  }
  const p = st.public;
  const next: SlotState = {
    public: { ...p, games: p.games + 1, big: p.big + (bonus === "BIG" ? 1 : 0), reg: p.reg + (bonus === "REG" ? 1 : 0), sinceBonus: bonus ? 0 : p.sinceBonus + 1 },
    secret: {},
  };
  return { role: role?.id ?? null, small: pay, bonus, align, stake, payout, next };
}

export type SlotGame = { role: string | null; small: number; bonus: "BIG" | "REG" | null; align: number; stake: number; payout: number };

/**
 * 1000円分ずつの抽選（SPEC §19-53）。credit 枚のクレジットで、打てるだけまとめて抽選する。
 * 払い出しはクレジットに入って、そのまま打ち続ける。ボーナスが来たら（消化まで済ませて）そこで区切る。
 * 返す stake / payout は、払った枚数と戻す枚数（credit が足りずに揃えるまでの1枚掛けで割り込んだら、その分も stake）
 */
export function playSlotBatch(st: SlotState, setting: number, credit: number, maxGames: number, rng: Rng, spec = MYJUG) {
  const games: SlotGame[] = [];
  let cur = st, c = credit;
  while (c >= spec.betPerGame && games.length < maxGames) {
    const r = playSlot(cur, setting, rng, spec);
    games.push({ role: r.role, small: r.small, bonus: r.bonus, align: r.align, stake: r.stake, payout: r.payout });
    c += r.payout - r.stake;
    cur = r.next;
    if (r.bonus) break;
  }
  return { games, stake: credit + Math.max(0, -c), payout: Math.max(0, c), next: cur };
}
