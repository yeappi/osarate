import { pickWeighted, type Rng } from "./rng";

// 設定（1〜6）と機械割（SPEC §12 の表）。値は oshi_settings の play_setting_weights / play_rtp を渡す
export const DEFAULT_WEIGHTS = [4, 2, 2, 2, 1, 1];
export const DEFAULT_RTP = [0.967, 0.975, 0.988, 1.028, 1.057, 1.092];

export function drawSetting(weights: number[], rng: Rng): number {
  return pickWeighted(weights, rng) + 1;
}

export function rtpOf(setting: number, rtp: number[] = DEFAULT_RTP): number {
  return rtp[Math.min(Math.max(setting, 1), rtp.length) - 1];
}
