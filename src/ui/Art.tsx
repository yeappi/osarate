import { stickerImageUrl } from "@/domain/sticker-image";
import { cx } from "./cx";

/** シールの絵。画像がないものは名前の丸で代用。影つき */
export function StickerArt({ name, path, className, style, gray }: { name: string; path: string | null | undefined; className?: string; style?: React.CSSProperties; gray?: boolean }) {
  const url = stickerImageUrl(path ?? null);
  if (!url)
    return (
      <span className={cx("grid aspect-square w-[70%] place-items-center rounded-full bg-fill p-1.5 text-center text-[11px] text-ink-2", className)} style={style}>
        {name}
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={name} style={style} className={cx("block object-contain", !className?.includes("max-") && "max-h-full max-w-full", gray ? "opacity-[.32] brightness-[1.15] grayscale" : "sticker", className)} />
  );
}
