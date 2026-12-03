"use client";

import { useSetting } from "@/client/queries";
import { useQuery } from "@/client/store";
import { sb } from "@/client/supabase";

/** コインの貸し出し・精算のレート */
export function useSpinConfig() {
  const rateIn = useSetting<number>("pachi_ball_rate_in");
  const rateOut = useSetting<number>("pachi_ball_rate_out");
  return { rateIn: rateIn.data ?? 1, rateOut: rateOut.data ?? 1 };
}

// ---------------------------------------------------------------- 猫競馬・スクラッチ（SPEC §12.2）

export type PlayUnit<P> = { slot: number; fresh: boolean; version: number; public: P };
export type PlayUnits<P> = { today: string; used: number; cap: number | null; units: PlayUnit<P>[] };
export type CatsPublic = { cats: { name: string; odds: number; mood: string }[] };
export type ScratchPublic = { kind: string; price: number };

export function usePlayUnits<P>(game: "cats" | "scratch" | "pond" | "pachinko" | "slot") {
  return useQuery(`play:${game}`, async () => {
    const { data, error } = await sb().rpc("oshi_play_units", { p_game: game });
    if (error) throw new Error("準備中です");
    return data as PlayUnits<P>;
  });
}

/** 釣り堀の図鑑（種類ごとの釣った数・いちばん大きい） */
export function usePondDex() {
  return useQuery("ponddex", async () => {
    const { data, error } = await sb().rpc("oshi_pond_dex");
    if (error) throw new Error("準備中です");
    return (data ?? []) as { species: number; count: number; max: number }[];
  });
}
