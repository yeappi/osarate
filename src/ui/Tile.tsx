import Link from "next/link";
import { StickerArt } from "./Art";
import { cx } from "./cx";

/** 3列のマス（画面案 .grid3） */
export function TileGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("grid grid-cols-3 gap-2.5", className)}>{children}</div>;
}

type TileProps = {
  name: string;
  image: string | null | undefined;
  /** 左上の小さな札（購入可・あと5日・×2 など） */
  badge?: React.ReactNode;
  /** 札を墨の面にする */
  badgeSolid?: boolean;
  /** 名前の下（値段など） */
  sub?: React.ReactNode;
  /** 持っていない・売り切れ：絵を灰色に */
  off?: boolean;
  selected?: boolean;
  href?: string;
  onClick?: () => void;
};

/** シール1つのマス（画面案 .cell） */
export function Tile({ name, image, badge, badgeSolid, sub, off, selected, href, onClick }: TileProps) {
  const body = (
    <>
      <div className={cx("relative grid aspect-square place-items-center rounded-m bg-tile", selected && "shadow-[inset_0_0_0_2px_var(--t-primary)]")}>
        <span className="absolute inset-[15%] flex items-center justify-center">
          <StickerArt thumb name={name} path={image} gray={off} className="max-h-full max-w-full" />
        </span>
        {badge && (
          <span className={cx("absolute left-1.5 top-1.5 rounded-full px-[7px] py-px text-[10px] tracking-[0.04em]", badgeSolid ? "bg-ink text-surface" : "text-ink-2 shadow-hair")}>{badge}</span>
        )}
      </div>
      <b className="text-center text-[11px] font-semibold leading-tight">{name}</b>
      {sub && <span className="-mt-[3px] text-center font-figure text-xs text-ink-2 tabular-nums">{sub}</span>}
    </>
  );
  const cls = "flex flex-col items-stretch gap-1.5 text-left active:scale-[0.98]";
  if (href)
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls} aria-pressed={selected}>
      {body}
    </button>
  );
}
