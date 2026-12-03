import { STICKER_BUCKET } from "@/config/app";

/** シールの画像の URL。"/" で始まるものはアプリ同梱の公式シール（public/stickers） */
export function stickerImageUrl(path: string | null, thumb = false): string | null {
  if (!path) return null;
  // public/stickers/t/ に 256px の WebP がある（scripts で作る。元の画像を足したら作り直す）
  if (thumb && path.startsWith("/stickers/") && !path.startsWith("/stickers/t/")) return `/stickers/t/${path.slice(10).replace(/\.[a-z]+$/i, "")}.webp`;
  if (path.startsWith("/")) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${STICKER_BUCKET}/${path}`;
}
