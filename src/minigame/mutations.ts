"use client";

// 遊び場（パチ屋）。本体とは「コイン（DBの列名は balls）」と「ポイント増減」だけでつながる
import { linkEmail } from "@/client/mutations";
import { invalidate, invalidateAll } from "@/client/store";
import { sb } from "@/client/supabase";
import type { ActionState } from "@/domain/action";
import { toUserMessage } from "@/domain/errors";

async function call<T>(fn: string, args: Record<string, unknown>, msg: (d: T) => string): Promise<ActionState> {
  const { data, error } = await sb().rpc(fn, args);
  if (error) return { ok: false, message: toUserMessage(error.message) };
  invalidateAll();
  return { ok: true, message: msg(data as T), data };
}
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const n = (fd: FormData, k: string) => Number(s(fd, k)) || null;

export const lend = (fd: FormData) =>
  call<{ balls: number }>("oshi_pachi_lend", { p_request_id: s(fd, "requestId"), p_points: n(fd, "points") }, (d) => `コインを借りました（持ちコイン ${d.balls}）`);

export const cashout = (fd: FormData) =>
  call<{ gained: number }>("oshi_pachi_cashout", { p_request_id: s(fd, "requestId"), p_balls: n(fd, "balls") }, (d) => `精算しました（+${d.gained}pt）`);

export const exchange = (fd: FormData) =>
  call("oshi_pachi_exchange", { p_request_id: s(fd, "requestId"), p_listing_id: n(fd, "listingId") }, () => "景品と交換しました（バッグに入りました）");

/**
 * メールがまだの人の交換（画面案 Y03m）。確認メールを送ってから、景品を取っておく（コインはここで引く）。
 * メールのボタンが押されたら finishHold で交換を終える
 */
export async function holdExchange(fd: FormData): Promise<ActionState> {
  const mail = await linkEmail(fd);
  if (!mail?.ok) return mail;
  const { error } = await sb().rpc("oshi_pachi_hold_exchange", { p_request_id: s(fd, "requestId"), p_listing_id: n(fd, "listingId") });
  invalidateAll();
  if (error) return { ok: false, message: `確認メールは送りました。ただ、景品を取っておけませんでした（${toUserMessage(error.message)}）` };
  return { ok: true, message: mail.message };
}

/** 取り置きを終える。status: done（交換できた）／waiting（まだ確認されていない）／refunded（交換できずコインを戻した）／none */
export async function finishHold(): Promise<{ status: string; reason?: string; price?: number } | null> {
  const { data, error } = await sb().rpc("oshi_pachi_finish_hold");
  if (error) return null;
  invalidateAll();
  return data as { status: string; reason?: string; price?: number };
}

export async function cancelHold(): Promise<boolean> {
  const { error } = await sb().rpc("oshi_pachi_cancel_hold");
  invalidateAll();
  return !error;
}

/** はじめての1,000コイン。claim=false で受け取れるかだけを見る */
export async function firstCoins(claim: boolean): Promise<{ available: boolean; granted: number; amount?: number } | null> {
  const { data, error } = await sb().rpc("oshi_pachi_first_coins", { p_claim: claim });
  if (error) return null;
  if (claim) invalidateAll();
  return data as { available: boolean; granted: number; amount?: number };
}

/** 猫競馬・スクラッチ：サーバーの抽選を呼ぶ（POST /api/play/[game]）。結果は DB が保存したもの */
export async function play(
  game: "cats" | "scratch" | "pond" | "pachinko" | "slot",
  body: { action: "refresh" | "play" | "spin" | "batch" | "bait" | "cast" | "hook"; slot?: number; pick?: number; bet?: number; spot?: number; depth?: number; offset?: number | null; spins?: number; requestId?: string },
) {
  const res = await fetch(`/api/play/${game}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ requestId: crypto.randomUUID(), ...body }),
  });
  const json = (await res.json().catch(() => ({ ok: false, message: "通信できませんでした" }))) as { ok: boolean; message?: string; result?: Record<string, unknown> };
  // 取り直すのは持ちコインとこの遊びの台だけ（表示中の全部は取り直さない）
  invalidate(["me", `play:${game}`, ...(game === "pond" ? ["ponddex"] : [])]);
  return json;
}
