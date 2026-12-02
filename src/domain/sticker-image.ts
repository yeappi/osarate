import { STICKER_BUCKET } from "@/config/app";

/** シールの画像の URL。"/" で始まるものはアプリ同梱の公式シール（public/stickers） */
export function stickerImageUrl(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("/")) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${STICKER_BUCKET}/${path}`;
}
