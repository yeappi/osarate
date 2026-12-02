import { cx } from "./cx";

// 名前から決まる色（画像のないアイコン）
const COLORS = ["#56667d", "#b07a5c", "#6c8a7d", "#7d6c8a", "#a9847a", "#8a7a63"];
export function avatarColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return COLORS[h % COLORS.length];
}

/** 丸いアイコン。画像がなければ名前の1文字目 */
export function Avatar({ name, url, size = 40, ring, className }: { name: string; url?: string | null; size?: number; ring?: "nav" | "nav-on" | "card"; className?: string }) {
  const shadow =
    ring === "card"
      ? "shadow-[0_0_0_3px_var(--t-surface),0_0_0_4px_var(--t-hair),0_10px_24px_rgba(43,39,34,0.14)]"
      : ring === "nav-on"
        ? "shadow-[0_0_0_1.5px_var(--t-surface),0_0_0_3px_var(--t-ink)]"
        : ring === "nav"
          ? "shadow-[0_0_0_1.5px_var(--t-surface),0_0_0_2.5px_var(--t-hair)]"
          : "";
  return (
    <span
      className={cx("grid flex-none place-items-center overflow-hidden rounded-full font-figure text-white", shadow, className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: avatarColor(name) }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        name.slice(0, 1)
      )}
    </span>
  );
}
