import type { Listing } from "@/domain/types";

// SHOP・景品交換所の品物まわりの小さな計算（画面には出さない）
export const listingName = (l: Listing) => l.sticker_type?.name ?? l.book_type?.name ?? "";
export const soldOut = (l: Listing) => l.stock != null && l.stock - l.sold_count <= 0;
export const stockLeft = (l: Listing) => (l.stock == null ? null : Math.max(0, l.stock - l.sold_count));

/** 「あと 5日」「きょうまで」「のこり 12」 */
export function limitLabel(l: Listing): string | null {
  if (l.ends_at) {
    const days = Math.ceil((Date.parse(l.ends_at) - Date.now()) / 86400000);
    if (days <= 14) return days <= 1 ? "きょうまで" : `あと ${days}日`;
  }
  const left = stockLeft(l);
  return left == null ? null : `のこり ${left}`;
}

const RARITY: Record<string, string> = { common: "コモン", rare: "レア", epic: "エピック", legend: "レジェンド", legendary: "レジェンド" };
export const rarityName = (r: string | null | undefined) => (r ? (RARITY[r] ?? r) : "");
