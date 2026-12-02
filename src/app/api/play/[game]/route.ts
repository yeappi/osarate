import { NextResponse } from "next/server";
import { toUserMessage } from "@/domain/errors";
import { drawRace, runRace, type CatsState } from "@/minigame/engine/cats";
import { cryptoRng } from "@/minigame/engine/rng";
import { drawTicket, playTicket, type ScratchState } from "@/minigame/engine/scratch";
import { DEFAULT_RTP, DEFAULT_WEIGHTS, drawSetting, rtpOf } from "@/minigame/engine/settings";
import { createSupabaseAdmin } from "@/server/supabase/admin";
import { createSupabaseServer } from "@/server/supabase/server";

/**
 * 遊び場の抽選（SPEC §12.2）。POST {action:'refresh'|'play', requestId, slot, pick?, bet?}
 * 1. 本人をセッションで確認 2. 台の状態を読む（Service Role・user_id を本人に固定）3. 入力を確認
 * 4. エンジンで計算 5. _oshi_play_settle で精算（返すのは DB が保存した結果。再送なら前回の結果）
 */
const GAMES = ["cats", "scratch"] as const;
type Game = (typeof GAMES)[number];
const fail = (status: number, message: string) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: Request, ctx: { params: Promise<{ game: string }> }) {
  const { game } = await ctx.params;
  if (!GAMES.includes(game as Game)) return fail(404, "この遊びはありません");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return fail(503, "いまは準備中です（サーバーの設定待ち）");

  const user = (await (await createSupabaseServer()).auth.getUser()).data.user;
  if (!user) return fail(401, "ログインしてください");
  const body = (await req.json().catch(() => null)) as { action?: string; requestId?: string; slot?: number; pick?: number; bet?: number } | null;
  if (!body?.requestId || !/^[0-9a-f-]{36}$/i.test(body.requestId)) return fail(400, "やり直してください");

  const admin = createSupabaseAdmin();
  const settings = Object.fromEntries(
    ((await admin.from("oshi_settings").select("key, value").like("key", "play_%")).data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]),
  ) as Record<string, unknown>;
  const weights = (settings.play_setting_weights as number[]) ?? DEFAULT_WEIGHTS;
  const rtpTable = (settings.play_rtp as number[]) ?? DEFAULT_RTP;
  const price = Number(settings.play_scratch_price ?? 250);
  const bets = (settings.play_cats_bets as number[]) ?? [250, 500, 1000];
  const rng = cryptoRng();
  const draw = (setting: number): CatsState | ScratchState => (game === "cats" ? drawRace(rtpOf(setting, rtpTable), rng) : drawTicket(price, rng));

  if (body.action === "refresh") {
    const units = [1, 2, 3].map((slot) => {
      const setting = drawSetting(weights, rng);
      return { slot, setting, state: draw(setting) };
    });
    const r = await admin.rpc("_oshi_play_put_units", { p_uid: user.id, p_request_id: body.requestId, p_game: game, p_units: units });
    return r.error ? fail(400, toUserMessage(r.error.message)) : NextResponse.json({ ok: true });
  }

  if (body.action !== "play") return fail(400, "やり直してください");
  const slot = Number(body.slot);
  if (![1, 2, 3].includes(slot)) return fail(400, "やり直してください");
  const unit = (
    await admin.from("oshi_play_units").select("setting, state, version").eq("user_id", user.id).eq("game", game).eq("slot_no", slot).maybeSingle()
  ).data as { setting: number; state: CatsState | ScratchState; version: number } | null;
  if (!unit) return fail(409, toUserMessage("unit_expired"));
  const rtp = rtpOf(unit.setting, rtpTable);

  let stake: number, payout: number, result: Record<string, unknown>;
  if (game === "cats") {
    const pick = Number(body.pick), bet = Number(body.bet);
    if (!(pick >= 0 && pick < 6) || !bets.includes(bet)) return fail(400, toUserMessage("invalid_bet"));
    const st = unit.state as CatsState;
    const r = runRace(st, pick, bet, rng);
    stake = bet;
    payout = r.payout;
    result = { game, slot, pick, bet, order: r.order, winner: r.winner, odds: st.public.cats[pick].odds, cats: st.public.cats.map((c) => c.name) };
  } else {
    const r = playTicket(unit.state as ScratchState, rtp, rng);
    stake = (unit.state as ScratchState).public.price;
    payout = r.payout;
    result = { game, slot, grid: r.grid, mult: r.mult, kind: (unit.state as ScratchState).public.kind };
  }
  const s = await admin.rpc("_oshi_play_settle", {
    p_uid: user.id,
    p_request_id: body.requestId,
    p_game: game,
    p_slot: slot,
    p_version: unit.version,
    p_stake: stake,
    p_payout: payout,
    p_used: 1,
    p_new_state: draw(unit.setting), // 遊んだら同じ設定で次のレース・券に替える
    p_result: result,
  });
  if (s.error) return fail(409, toUserMessage(s.error.message));
  return NextResponse.json({ ok: true, result: s.data });
}
