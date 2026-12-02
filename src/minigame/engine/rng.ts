// 乱数（SPEC §12.2）。本番は crypto、テストはシード固定
export type Rng = { next(): number };

export function cryptoRng(): Rng {
  const buf = new Uint32Array(1);
  return {
    next() {
      globalThis.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    },
  };
}

/** テスト用（mulberry32） */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** 重みで1つ選ぶ（添字を返す） */
export function pickWeighted(weights: number[], rng: Rng): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng.next() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}
