import { cx } from "./cx";

/** 細い棒（画面案 .meter） */
export const Meter = ({ pct, className }: { pct: number; className?: string }) => (
  <div className={cx("h-[3px] overflow-hidden rounded-sm bg-paper-2", className)}>
    <i className="block h-full bg-ink transition-[width]" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
  </div>
);

/** 大きい％（画面案 .pct） */
export const Percent = ({ pct, className }: { pct: number; className?: string }) => (
  <span className={cx("figure text-xl", className)}>
    {pct}
    <small className="ml-px text-xs">%</small>
  </span>
);

/** 集め具合（画面案 .progress）：大きい％、棒、○ / ○ 種 */
export function Progress({ owned, total, unit = "種" }: { owned: number; total: number; unit?: string }) {
  const pct = total ? Math.round((owned / total) * 100) : 0;
  return (
    <div className="mb-[18px] mt-1 flex items-center gap-3.5">
      <Percent pct={pct} className="text-[26px]" />
      <Meter pct={pct} className="flex-1" />
      <span className="whitespace-nowrap text-xs text-ink-3">
        {owned} / {total} {unit}
      </span>
    </div>
  );
}
