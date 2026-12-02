import { describe, expect, it } from "vitest";
import { drawRace, fitOdds, runRace } from "./cats";
import { seededRng } from "./rng";
import { BASE_TIERS, drawTicket, playTicket, tiersFor } from "./scratch";
import { DEFAULT_RTP } from "./settings";

describe("猫競馬", () => {
  it("6つの設定で、どの猫でも機械割が設定の値に近い（0.02%以内）", () => {
    for (const rtp of DEFAULT_RTP) {
      const { odds, probs } = fitOdds(rtp, [0.36, 0.24, 0.16, 0.12, 0.08, 0.04]);
      expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
      // 勝つ確率×オッズ はどの猫でも同じ（＝機械割）
      for (let i = 1; i < 6; i++) expect(probs[i] * odds[i]).toBeCloseTo(probs[0] * odds[0], 9);
      const actual = 1 / odds.reduce((a, o) => a + 1 / o, 0);
      expect(Math.abs(actual - rtp)).toBeLessThan(0.0002);
    }
  });
  it("模擬で機械割が理論値の±1%以内", () => {
    const rng = seededRng(7);
    const st = drawRace(1.028, rng);
    let paid = 0;
    const n = 200000;
    for (let i = 0; i < n; i++) paid += runRace(st, i % 6, 1000, rng).payout;
    expect(Math.abs(paid / (n * 1000) - 1.028)).toBeLessThan(0.01);
  });
});

describe("スクラッチ", () => {
  it("設定ごとに Σ(確率×倍率) が機械割に一致", () => {
    for (const rtp of DEFAULT_RTP) {
      const t = tiersFor(rtp, BASE_TIERS);
      expect(Math.abs(t.reduce((a, [m, p]) => a + m * p, 0) - rtp)).toBeLessThan(1e-9);
    }
  });
  it("当たりは3つ揃いがちょうど1組、外れは揃いなし", () => {
    const rng = seededRng(3);
    for (let i = 0; i < 3000; i++) {
      const r = playTicket(drawTicket(250, rng), 1.0, rng);
      const c = new Map<string, number>();
      r.grid.forEach((g) => c.set(g, (c.get(g) ?? 0) + 1));
      const triples = [...c.values()].filter((v) => v >= 3).length;
      expect(r.grid).toHaveLength(6);
      expect(triples).toBe(r.mult > 0 ? 1 : 0);
    }
  });
});

import { FISH, cast, drawPond, hook } from "./pond";

describe("釣り堀", () => {
  it("60種（根魚30・回遊魚20・どこでも10）、名前は重ならない", () => {
    expect(FISH).toHaveLength(60);
    expect(new Set(FISH.map((f) => f.name)).size).toBe(60);
  });
  it("合わせの時間に入れば釣れて、早い・遅いはバラす", () => {
    const rng = seededRng(11);
    let st = drawPond(1, 0);
    st.public.bait = 10000;
    let got = 0;
    for (let i = 0; i < 2000; i++) {
      const c = cast(st, 4, 0.5, 1, 0, rng);
      st = c.next;
      if (!c.bite) continue;
      const h = hook(st, 10, rng);
      expect(h.ok).toBe(true);
      st = h.next;
      got++;
    }
    expect(got).toBeGreaterThan(0);
    const c = cast({ ...st, public: { ...st.public, bait: 5 } }, 4, 0.5, 1, 0, rng);
    if (c.bite) expect(hook(c.next, -50, rng).ok).toBe(false);
  });
});

// ---- パチンコ（海の話 99）・スロット（マイジャグルⅥ）。pachilife から移した数値が変わっていないか
import { UMI99, drawMachine, spinNormal } from "./pachinko";
import { MYJUG, drawSlot, playSlot, slotRates } from "./slot";

describe("パチンコ・スロット", () => {
  it("海の話99：通常1回転あたりの払い出しの期待値が evPerSpin（15.5玉）に近い", () => {
    const rng = seededRng(11);
    let st = drawMachine(1), spins = 0, pay = 0;
    while (spins < 1_500_000) {
      const r = spinNormal(st, 1000, rng);
      spins += r.used;
      pay += r.payout;
      st = r.next;
    }
    expect(Math.abs(pay / spins - UMI99.evPerSpin)).toBeLessThan(0.35);
  });

  it("マイジャグルⅥ：設定1〜6の機械割（解析）が pachilife と同じ", () => {
    expect(slotRates(MYJUG).map((x) => Math.round(x * 1000) / 10)).toEqual([96.7, 97.5, 98.8, 102.8, 105.7, 109.2]);
  });

  it("マイジャグルⅥ：遊んだ結果が解析の機械割に近い（設定6）", () => {
    const rng = seededRng(5);
    let st = drawSlot(1), IN = 0, OUT = 0;
    for (let i = 0; i < 600_000; i++) {
      const r = playSlot(st, 6, rng);
      IN += r.stake;
      OUT += r.payout;
      st = r.next;
    }
    expect(Math.abs(OUT / IN - slotRates()[5])).toBeLessThan(0.01);
  });
});
