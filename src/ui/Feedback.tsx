import { cx } from "./cx";
import { Button } from "./Button";

/** 画面の中に置くお知らせ（画面案 .notice）。info：薄いグレー、error：薄い赤、ok：薄い緑 */
export function Notice({ kind = "info", children, className }: { kind?: "info" | "error" | "ok"; children: React.ReactNode; className?: string }) {
  return (
    <div
      role={kind === "error" ? "alert" : undefined}
      className={cx(
        "mb-3.5 rounded-xl px-3.5 py-[11px] text-[12.5px] leading-relaxed [&_a]:font-semibold [&_a]:shadow-[inset_0_-1px_0_currentColor] [&_button]:font-semibold [&_button]:shadow-[inset_0_-1px_0_currentColor]",
        kind === "error" ? "bg-err-soft text-err" : kind === "ok" ? "bg-ok-soft text-ok" : "bg-fill text-ink-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** 空のとき（画面案 .empty-c）。題・説明・ボタン */
export function Empty({ title, body, actions }: { title: string; body?: React.ReactNode; actions?: { label: string; href: string }[] }) {
  return (
    <div className="px-3 pt-14 text-center">
      <b className="block font-figure text-lg tracking-[0.06em]">{title}</b>
      {body && <p className="mb-[22px] mt-3 text-[13px] leading-[1.8] text-ink-2">{body}</p>}
      {actions && (
        <div className={cx("grid gap-2.5", actions.length > 1 ? "grid-cols-2" : "mx-auto max-w-[240px] grid-cols-1")}>
          {actions.map((a, i) => (
            <Button key={a.href} href={a.href} kind={i === 0 ? "primary" : "secondary"}>
              {a.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 読み込み中・読み込み失敗 */
export function Loading({ error }: { error?: string }) {
  if (error) return <p className="py-6 text-center text-[13px] text-err">{error}</p>;
  return (
    <div role="status" className="flex justify-center py-8">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-3" />
      <span className="sr-only">読み込み中</span>
    </div>
  );
}
