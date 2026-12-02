// 見本データ（デザインボードの画面案と同じ数字にそろえる）
export const ME = {
  userId: "u1",
  profile: { user_id: "u1", handle: "yeappi", display_name: "やぴ", avatar_url: null, bio: "シールと喫茶店が好き。", charm_total: 12480, support_total: 36050 },
  wallet: { points: 2480, balls: 3200, login_streak: 2, last_login_date: null, login_bonus_available: true, is_admin: false },
};
const st = (i: number, name: string, img: string, state: "sealed" | "opened" = "sealed") => ({
  id: `s${i}`, type_id: i, owner_id: "u1", serial_no: 10 + i, state, gifted: false, acquired_at: "2026-12-01",
  type: { id: i, name, image_path: img, width: 120, height: 120, rarity: "common", charm: 10, price: 100 },
});
export const SEALED = [st(1, "ふつうのパック", "/stickers/pop_pop_lucky.png"), st(2, "ふつうのパック", "/stickers/pop_pop_lucky.png"), st(3, "ふつうのパック", "/stickers/pop_pop_lucky.png")];
export const BOOKS = [
  { id: "b1", type_id: 1, owner_id: "u1", serial_no: 1, type: { id: 1, name: "クラフト", theme: "kraft", page_count: 4 } },
  { id: "b2", type_id: 2, owner_id: "u1", serial_no: 2, type: { id: 2, name: "ミッドナイト", theme: "midnight", page_count: 4 } },
  { id: "b3", type_id: 3, owner_id: "u1", serial_no: 3, type: { id: 3, name: "ローズ", theme: "rose", page_count: 4 } },
];
export const QUESTS = [
  { code: "starter", title: "はじめのシールを選ぶ", points: 30, done: true, claimed: true },
  { code: "open", title: "シールを開封する", points: 40, done: true, claimed: true },
  { code: "place", title: "名刺のボードにシールを1枚はる", points: 100, done: false, claimed: false },
  { code: "follow", title: "だれかをフォローする", points: 30, done: false, claimed: false },
  { code: "exchange", title: "遊び場で景品と交換する", points: 700, done: false, claimed: false },
];

const lt = (id: number, name: string, img: string, price: number, extra: Record<string, unknown> = {}) => ({
  id, venue: "shop", price, stock: null, sold_count: 0, per_user_limit: null, starts_at: null, ends_at: null,
  sticker_type: { id, name, image_path: img, width: 120, height: 120, rarity: "rare", charm: 10, price }, book_type: null, ...extra,
});
const days = (n: number) => new Date(Date.now() + n * 86400000 - 3600000).toISOString();
export const SHOP = [
  lt(1, "黄金の孔雀", "/stickers/legend_peacock.webp", 45000, { stock: 50, sold_count: 32, ends_at: days(2) }),
  lt(2, "ステンドグラスの月", "/stickers/legend_moon.webp", 24000, { ends_at: days(5) }),
  lt(3, "タロット・月", "/stickers/dream_dd_tarot.png", 3200, { ends_at: days(9) }),
  lt(4, "モータークラブ", "/stickers/dark_dk_emblem.png", 1800, { stock: 20, sold_count: 8 }),
  lt(5, "地下の半券", "/stickers/dark_dk_ticket.png", 900, { ends_at: days(2) }),
  lt(6, "サーフクラブ", "/stickers/fresh_fr_surf.png", 1500, { stock: 40, sold_count: 10 }),
  lt(7, "ゲームメダル", "/stickers/pop_pop_medal.png", 600, { ends_at: days(14) }),
];

export const RANKING = [
  ["mio_s", "みお", 58920], ["ren_k", "れん", 41300], ["yuzu", "ゆず", 27115], ["sora_09", "そら", 19540], ["haru_n", "はる", 12860],
].map(([handle, display_name, value], i) => ({ user_id: `r${i}`, handle, display_name, avatar_url: null, rnk: i + 1, value }));

export const UNITS = {
  pond: { today: "2026-12-02", used: 0, cap: 8000, units: ["はるの池", "なつの池", "あきの池"].map((name, i) => ({ slot: i + 1, fresh: true, version: 0, public: { name, bait: 0, busy: false, t0: 0, wary: [], pending: null } })) },
  cats: { today: "2026-12-02", used: 0, cap: 100, units: [1, 2, 3].map((s) => ({ slot: s, fresh: true, version: 0, public: { cats: ["ミケ", "クロ", "トラ", "シロ", "ハチ", "サバ"].map((name, i) => ({ name, odds: 1.8 + i * 1.3, mood: ["ごきげん", "ふつう", "ねむそう"][i % 3] })) } })) },
  scratch: { today: "2026-12-02", used: 0, cap: 400, units: ["ひまわり", "ほし", "はーと"].map((kind, i) => ({ slot: i + 1, fresh: true, version: 0, public: { kind, price: 100 } })) },
};
Object.assign(UNITS, {
  pachinko: { today: "2026-12-02", used: 187, cap: 8000, units: [1, 2, 3].map((s) => ({ slot: s, fresh: true, version: 0, public: { name: `${s}番台`, model: "海の話 99", sinceHit: 82, hitsToday: 0 } })) },
  slot: { today: "2026-12-02", used: 0, cap: 8000, units: [1, 2, 3].map((s) => ({ slot: s, fresh: true, version: 0, public: { name: `${s + 3}番台`, model: "マイジャグルⅥ", games: 120, big: 1, reg: 0, sinceBonus: 38 } })) },
});
export const MACHINES = [1, 2, 3, 4, 5, 6].map((id) => ({ id, name: `${id}番台`, spins: 0, hits: 0, big_hits: 0, max_payout: 0 }));
export const PRIZES = [
  ["はじめての一枚", "/stickers/fresh_fr_wave.png", 1000, 1, "common"], ["LUCKY!", "/stickers/pop_pop_lucky.png", 8000, null, "common"], ["ゲームメダル", "/stickers/pop_pop_medal.png", 12000, null, "rare"],
  ["はじまりの灯り", "/stickers/legend_chandelier.webp", 30000, null, "common"], ["モータークラブ", "/stickers/dark_dk_emblem.png", 60000, null, "rare"], ["ステンドグラスの月", "/stickers/legend_moon.webp", 150000, null, "legend"],
].map(([name, img, price, lim, rarity], i) => ({ id: 100 + i, venue: "prize", price, stock: null, sold_count: 0, per_user_limit: lim, starts_at: null, ends_at: null,
  sticker_type: { id: 100 + i, name, image_path: img, width: 120, height: 120, rarity, charm: 10, price }, book_type: null }));

const bg = (id: string, img: string, x: number, y: number, w: number) => ({ sticker_id: id, name: id, image_path: img, w, h: w, x, y });
export const SHOWCASE = {
  favorites: [],
  background: [
    bg("crown", "/stickers/legend_crown.webp", 20, 66, 132), bg("tarot", "/stickers/dream_dd_tarot.png", 284, 78, 72),
    bg("perfume", "/stickers/legend_perfume.webp", 34, 566, 58), bg("surf", "/stickers/fresh_fr_surf.png", 270, 572, 92),
    bg("medal", "/stickers/pop_pop_medal.png", 118, 620, 54), bg("wave", "/stickers/fresh_fr_wave.png", 196, 660, 64),
  ],
};

export const TRANSFERS = [
  { id: "t1", kind: "gift", from_user: "x1", to_user: "u1", reward: 30, message: "応援してるよ", seen_at: null, created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    from: { handle: "mio_s", display_name: "みお" }, to: { handle: "yeappi", display_name: "やぴ" }, sticker: { type: { name: "シール1枚" } } },
  { id: "t2", kind: "gift", from_user: "x2", to_user: "u1", reward: 30, message: null, seen_at: "x", created_at: new Date(Date.now() - 30 * 3600000).toISOString(),
    from: { handle: "ren_k", display_name: "れん" }, to: { handle: "yeappi", display_name: "やぴ" }, sticker: { type: { name: "シール1枚" } } },
];
export const STORAGE = [
  ["アンティークの香水瓶", "/stickers/legend_perfume.webp"], ["夜の月", "/stickers/dark_dk_moon.png"], ["LUCKY!", "/stickers/pop_pop_lucky.png"],
  ["地下の半券", "/stickers/dark_dk_ticket.png"], ["なみ", "/stickers/fresh_fr_wave.png"], ["タロット・月", "/stickers/dream_dd_tarot.png"],
].map(([name, img], i) => ({ id: `o${i}`, type_id: 200 + i, owner_id: "u1", serial_no: i, state: "opened", gifted: false, acquired_at: "2026-12-01",
  type: { id: 200 + i, name, image_path: img, width: 120, height: 120, rarity: "common", charm: 10, price: 100 } }));

export const DEX = [
  ["宝石の王冠", "/stickers/legend_crown.webp", true, false, 0], ["ステンドグラスの月", "/stickers/legend_moon.webp", false, true, 24000], ["黄金の孔雀", "/stickers/legend_peacock.webp", false, true, 45000],
  ["アンティークの香水瓶", "/stickers/legend_perfume.webp", true, false, 0], ["タロット・月", "/stickers/dream_dd_tarot.png", true, false, 0], ["サーフクラブ", "/stickers/fresh_fr_surf.png", true, false, 0],
  ["モータークラブ", "/stickers/dark_dk_emblem.png", true, false, 0], ["夜の月", "/stickers/dark_dk_moon.png", false, true, 1800], ["地下の半券", "/stickers/dark_dk_ticket.png", true, false, 0],
].map(([name, image_path, owned, dex_purchasable, price], i) => ({ type_id: i, name, image_path, owned, dex_purchasable, price, width: 120, height: 120, rarity: "rare", charm: 10, series: null, category: "theme" }));

export const PACKS = [
  { ...SEALED[0], id: "p0", type_id: 0, type: { ...SEALED[0].type, name: "印のパック" } },
  { ...SEALED[1], id: "p1", type_id: 1, type: { ...SEALED[1].type, name: "夜のパック" } },
  { ...SEALED[2], id: "p2", type_id: 2, type: { ...SEALED[2].type, name: "桜のパック" } },
];
