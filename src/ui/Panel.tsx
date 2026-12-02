import { cx } from "./cx";

/** シールを大きく見せる面（画面案 .panel） */
export function Panel({ children, badge, className }: { children: React.ReactNode; badge?: React.ReactNode; className?: string }) {
  return (
    <div className={cx("relative flex h-[200px] items-center justify-center rounded-l bg-tile p-5", className)}>
      {children}
      {badge && <span className="absolute left-3 top-3 rounded-full bg-ink px-[7px] py-px text-[10px] tracking-[0.04em] text-surface">{badge}</span>}
    </div>
  );
}

/** 画面の下に貼りつく操作の帯（画面案 .actbar） */
export function ActionBar({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[35] mx-auto max-w-[430px] bg-surface px-5 pb-[max(30px,env(safe-area-inset-bottom))] pt-3.5 shadow-[0_-1px_0_var(--t-hair),0_-14px_30px_rgba(43,39,34,.06)]">
      {children}
      {note && <small className="mt-2 block text-center text-[11px] text-ink-3">{note}</small>}
    </div>
  );
}

/** 「あなたの残高 2,480pt → 1,480pt」（画面案 .mine） */
export function BalanceLine({ label = "あなたの残高", from, to, short, unit = "pt" }: { label?: string; from: string; to: string; short?: boolean; unit?: string }) {
  return (
    <div className="mt-2 flex justify-between text-xs text-ink-2">
      <span>{label}</span>
      <b className={cx("font-semibold tabular-nums", short ? "text-err" : "text-ink")}>
        {from}
        {unit} → {short ? "足りません" : `${to}${unit}`}
      </b>
    </div>
  );
}

/** 渡すもの → 相手（画面案 .flow） */
export function TransferFlow({ what, whatSub, who, whoSub }: { what: string; whatSub?: string; who: string; whoSub?: string }) {
  const side = (l: string, b: string, s?: string) => (
    <div>
      <span className="block text-[11px] text-ink-3">{l}</span>
      <b className="mt-0.5 block text-sm font-semibold">{b}</b>
      {s && <small className="text-[11px] text-ink-2">{s}</small>}
    </div>
  );
  return (
    <div className="mt-4 grid grid-cols-[1fr_24px_1fr] items-center rounded-l bg-fill p-3.5">
      {side("渡すもの", what, whatSub)}
      <i className="text-center not-italic text-ink-3">→</i>
      {side("相手", who, whoSub)}
    </div>
  );
}
