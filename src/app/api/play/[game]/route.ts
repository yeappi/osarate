// 本番の環境変数 SUPABASE_SERVICE_ROLE_KEY が要る（ない間は「準備中」を返す）
import { NextResponse } from "next/server";
import { toUserMessage } from "@/domain/errors";
import { drawRace, runRace, type CatsState } from "@/minigame/engine/cats";
import { cryptoRng } from "@/minigame/engine/rng";
import { FISH, TIERS, basketCasts, cast, drawPond, hook, type PondState } from "@/minigame/engine/pond";
import { drawTicket, playTicket, type ScratchState } from "@/minigame/engine/scratch";
import { drawMachine, spinBatch, spinCost, spinNormal, type PachiState } from "@/minigame/engine/pachinko";
import { drawSlot, playSlot, playSlotBatch, type SlotState } from "@/minigame/engine/slot";
import { DEFAULT_RTP, DEFAULT_WEIGHTS, drawSetting, rtpOf } from "@/minigame/engine/settings";
import { createSupabaseAdmin } from "@/server/supabase/admin";
import { createSupabaseServer } from "@/server/supabase/server";

/**
 * 遊び場の抽選（SPEC §12.2）。POST {action:'refresh'|'play', requestId, slot, pick?, bet?}
 * 1. 本人をセッションで確認 2. 台の状態を読む（Service Role・user_id を本人に固定）3. 入力を確認
 * 4. エンジンで計算 5. _oshi_play_settle で精算（返すのは DB が保存した結果。再送なら前回の結果）
 */
const GAMES = ["cats", "scratch", "pond", "pachinko", "slot"] as const;
// パチンコ（古い1回ずつの窓口）は1回のリクエストで最大何回転まわすか
const MAX_SPINS = 30;
// 1000円分（コイン）。パチンコ・スロットはこの単位でまとめて抽選する（SPEC §19-53）
const BATCH_COINS = 250;
const SLOT_CREDIT = 50;
type Game = (typeof GAMES)[number];
const fail = (status: number, message: string) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: Request, ctx: { params: Promise<{ game: string }> }) {
  const { game } = await ctx.params;
  if (!GAMES.includes(game as Game)) return fail(404, "この遊びはありません");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return fail(503, "いまは準備中です（サーバーの設定待ち）");

  const user = (await (await createSupabaseServer()).auth.getUser()).data.user;
  if (!user) return fail(401, "ログインしてください");
  const body = (await req.json().catch(() => null)) as {
    action?: string; requestId?: string; slot?: number; pick?: number; bet?: number; spot?: number; depth?: number; offset?: number | null; spins?: number;
  } | null;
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
  const baitPrice = Number(settings.pond_bait_price ?? 250);
  const now = Date.now();
  type State = CatsState | ScratchState | PondState | PachiState | SlotState;
  const draw = (setting: number, slot: number): State =>
    game === "cats"
      ? drawRace(rtpOf(setting, rtpTable), rng)
      : game === "scratch"
        ? drawTicket(price, rng)
        : game === "pachinko"
          ? drawMachine(slot)
          : game === "slot"
            ? drawSlot(slot)
            : drawPond(slot, now);

  if (body.action === "refresh") {
    const units = [1, 2, 3].map((slot) => {
      const setting = drawSetting(weights, rng);
      return { slot, setting, state: draw(setting, slot) };
    });
    const r = await admin.rpc("_oshi_play_put_units", { p_uid: user.id, p_request_id: body.requestId, p_game: game, p_units: units });
    return r.error ? fail(400, toUserMessage(r.error.message)) : NextResponse.json({ ok: true });
  }

  if (!["play", "spin", "batch", "bait", "cast", "hook"].includes(body.action ?? "")) return fail(400, "やり直してください");
  const slot = Number(body.slot);
  if (![1, 2, 3].includes(slot)) return fail(400, "やり直してください");
  const unit = (
    await admin.from("oshi_play_units").select("setting, state, version, day").eq("user_id", user.id).eq("game", game).eq("slot_no", slot).maybeSingle()
  ).data as { setting: number; state: State; version: number; day: string } | null;
  if (!unit) return fail(409, toUserMessage("unit_expired"));
  const rtp = rtpOf(unit.setting, rtpTable);
  // 今日のこり（回転・ゲーム）。まとめて抽選するときに、上限を超えないように数を決める
  const capOf = async () => {
    const cap = Number((settings.play_caps as Record<string, number> | undefined)?.[game] ?? Infinity);
    const d = (await admin.from("oshi_play_daily").select("used").eq("user_id", user.id).eq("game", game).eq("day", unit.day).maybeSingle()).data as { used: number } | null;
    return Math.max(0, cap - (d?.used ?? 0));
  };

  let stake = 0,
    payout = 0,
    used = 1,
    nextState: State | null = null,
    result: Record<string, unknown>;
  let record: { species: number; size: number } | null = null;
  if (game === "cats") {
    const pick = Number(body.pick), bet = Number(body.bet);
    if (!(pick >= 0 && pick < 6) || !bets.includes(bet)) return fail(400, toUserMessage("invalid_bet"));
    const st = unit.state as CatsState;
    const r = runRace(st, pick, bet, rng);
    stake = bet;
    payout = r.payout;
    nextState = draw(unit.setting, slot); // 遊んだら同じ設定で次のレースに替える
    result = { game, slot, pick, bet, order: r.order, winner: r.winner, odds: st.public.cats[pick].odds, cats: st.public.cats.map((c) => c.name) };
  } else if (game === "pachinko" && body.action === "batch") {
    // 1000円分：端数を足して、回せるだけまとめて抽選。当たりは消化まで、残りの回転もそのまま続ける
    const st = unit.state as PachiState;
    const cost = spinCost(rtp);
    const carry = st.secret?.carry ?? 0;
    const capLeft = await capOf();
    let n = Math.floor((carry + BATCH_COINS) / cost);
    stake = BATCH_COINS;
    if (n > capLeft) {
      n = capLeft;
      stake = Math.max(0, Math.ceil(n * cost - carry));
    }
    if (n <= 0) return fail(409, toUserMessage("daily_cap"));
    const r = spinBatch(st, n, rng);
    payout = r.payout;
    used = n;
    nextState = { ...r.next, secret: { carry: carry + stake - n * cost } };
    result = { game, slot, spins: n, segments: r.segments, total: r.payout, sinceHit: r.next.public.sinceHit };
  } else if (game === "slot" && body.action === "batch") {
    // 50枚分のクレジットで打てるだけ。ボーナスで区切る
    const capLeft = await capOf();
    if (capLeft <= 0) return fail(409, toUserMessage("daily_cap"));
    const r = playSlotBatch(unit.state as SlotState, unit.setting, SLOT_CREDIT, capLeft, rng);
    stake = r.stake;
    payout = r.payout;
    used = r.games.length;
    nextState = r.next;
    result = { game, slot, credit: SLOT_CREDIT, games: r.games, left: r.payout, total: r.next.public.games, big: r.next.public.big, reg: r.next.public.reg };
  } else if (game === "pachinko") {
    // 通常時を最大 n 回転。1回転の値段は台の設定（＝釘）で決まる。当たったらそこで止めて、当たりの消化まで済ませる
    const n = Math.min(MAX_SPINS, Math.max(1, Math.floor(Number(body.spins) || 1)));
    const r = spinNormal(unit.state as PachiState, n, rng);
    stake = Math.round(r.used * spinCost(rtp));
    payout = r.payout;
    used = r.used;
    nextState = r.next;
    result = { game, slot, used: r.used, sinceHit: r.next.public.sinceHit, yutime: r.yutime, hits: r.chain?.hits ?? [], total: r.payout, chainSpins: r.chain?.spins ?? 0 };
  } else if (game === "slot") {
    // 1ゲーム。ボーナスなら揃えるところと消化まで（設定はそのまま機械割の段階）
    const r = playSlot(unit.state as SlotState, unit.setting, rng);
    stake = r.stake;
    payout = r.payout;
    nextState = r.next;
    result = { game, slot, role: r.role, small: r.small, bonus: r.bonus, align: r.align, payout: r.payout, stake: r.stake, games: r.next.public.games, big: r.next.public.big, reg: r.next.public.reg };
  } else if (game === "scratch") {
    const r = playTicket(unit.state as ScratchState, rtp, rng);
    stake = (unit.state as ScratchState).public.price;
    payout = r.payout;
    nextState = draw(unit.setting, slot);
    result = { game, slot, grid: r.grid, mult: r.mult, kind: (unit.state as ScratchState).public.kind };
  } else {
    const st = unit.state as PondState;
    if (body.action === "bait") {
      // 餌1かご：コインを払って、何投できるかを池の状態で決める
      stake = baitPrice;
      used = 0;
      const n = basketCasts(unit.setting, rng);
      nextState = { ...st, public: { ...st.public, bait: st.public.bait + n, busy: true } };
      result = { game, slot, added: n, bait: st.public.bait + n };
    } else if (body.action === "cast") {
      const spot = Number(body.spot), depth = Number(body.depth);
      if (!(spot >= 0 && spot < 10) || !(depth >= 0 && depth <= 1)) return fail(400, "投げる所をたしかめてください");
      if (st.public.bait <= 0) return fail(409, "餌がありません。餌を入れてください");
      if (st.secret.pending) return fail(409, "合わせてから、つぎを投げてください");
      const c = cast(st, spot, depth, rtp, now, rng);
      nextState = c.next;
      result = c.bite ? { game, slot, bite: true, nibbles: c.nibbles, delay: c.delay, bait: c.next.public.bait } : { game, slot, bite: false, bait: c.next.public.bait };
    } else if (body.action === "hook") {
      const offset = body.offset === null || body.offset === undefined ? null : Number(body.offset);
      const h = hook(st, offset, rng);
      used = 0;
      nextState = h.next;
      payout = h.ok ? h.payout : 0;
      if (h.ok && h.fish) record = { species: h.fish.id, size: h.size };
      result = h.fish
        ? { game, slot, ok: h.ok, fish: h.fish.name, species: h.fish.id, tier: TIERS[h.fish.tier], size: h.size, reason: h.reason, window: h.window, bait: h.next.public.bait }
        : { game, slot, ok: false, reason: "none" };
    } else return fail(400, "やり直してください");
  }
  const s = await admin.rpc("_oshi_play_settle", {
    p_uid: user.id,
    p_request_id: body.requestId,
    p_game: game,
    p_slot: slot,
    p_version: unit.version,
    p_stake: stake,
    p_payout: payout,
    p_used: used,
    p_new_state: nextState,
    p_result: result,
  });
  if (s.error) return fail(409, toUserMessage(s.error.message));
  let first = false;
  if (record) {
    const r = await admin.rpc("_oshi_pond_record", { p_uid: user.id, p_request_id: body.requestId, p_species: record.species, p_size: record.size });
    first = r.data === true;
  }
  void FISH;
  return NextResponse.json({ ok: true, result: { ...(s.data as Record<string, unknown>), first } });
}
