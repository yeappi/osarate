import { StickerArt } from "./Art";
import { cx } from "./cx";

// 未開封のパックの色（種類ごと）とシール帳の表紙の色（theme 列ごと）
const PACK = ["#8a7a63", "#56667d", "#a9847a", "#6f8a7a", "#7a6f8f", "#9a7f5f"];
export const packColor = (typeId: number) => PACK[Math.abs(typeId) % PACK.length];
const BOOK: Record<string, string> = { kraft: "#d9c7a8", midnight: "#20263a", rose: "#ead5d5", kinari: "#e9e4d8", fukamidori: "#3f5a52" };
const BOOK_FALLBACK = ["#d9c7a8", "#20263a", "#ead5d5", "#c9d6cf", "#56667d"];
export const bookColor = (theme: string | null | undefined, i = 0) => (theme && BOOK[theme]) || BOOK_FALLBACK[Math.abs(i) % BOOK_FALLBACK.length];

/** 未開封のパック（画面案 .pack .p）。上に細い綴じ目、真ん中に名前の1文字 */
export function Pack({ typeId, name, big, className }: { typeId: number; name: string; big?: boolean; className?: string }) {
  return (
    <div
      className={cx(
        "relative grid aspect-[3/4] place-items-center overflow-hidden rounded-s shadow-pack",
        "before:absolute before:inset-x-0 before:top-0 before:h-3 before:bg-[repeating-linear-gradient(90deg,rgba(0,0,0,.08)_0_3px,transparent_3px_6px)]",
        className,
      )}
      style={{ background: packColor(typeId) }}
    >
      <span className={cx("font-figure text-white/90", big ? "text-5xl" : "text-[22px]")}>{name.slice(0, 1)}</span>
    </div>
  );
}

/** シール帳の表紙（画面案 .book .cover）。貼ってあるシールを少し載せられる */
export function BookCover({ color, stickers = [], className }: { color: string; stickers?: { name: string; image: string | null; x: number; y: number; w: number; r?: number }[]; className?: string }) {
  return (
    <div className={cx("relative aspect-[3/4] overflow-hidden rounded-[3px_6px_6px_3px] shadow-cover", className)} style={{ background: color }}>
      {stickers.map((s, i) => (
        <StickerArt thumb key={i} name={s.name} path={s.image} className="absolute max-h-none max-w-none" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, transform: s.r ? `rotate(${s.r}deg)` : undefined }} />
      ))}
    </div>
  );
}

/** 背表紙（画面案 .shelf .spine） */
export const Spine = ({ color }: { color: string }) => <span className="block h-[92px] rounded-[2px_4px_4px_2px] shadow-[inset_4px_0_0_rgba(0,0,0,.08),0_4px_10px_rgba(43,39,34,.1)]" style={{ background: color }} />;
