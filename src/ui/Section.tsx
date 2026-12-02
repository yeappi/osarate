import { cx } from "./cx";

/** 見出し（明朝）と右の小さな文字（画面案 .sec-h） */
export function SectionHead({ title, aside, className }: { title: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <div className={cx("mb-3.5 flex items-baseline justify-between gap-3", className)}>
      <h2 className="font-figure text-lg font-semibold tracking-[0.02em]">{title}</h2>
      {aside && <span className="flex gap-3 text-xs text-ink-3">{aside}</span>}
    </div>
  );
}

/** ひとまとまり。上のあきは gap（既定 26px） */
export function Section({ title, aside, children, className }: { title?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx("mt-[26px]", className)}>
      {title && <SectionHead title={title} aside={aside} />}
      {children}
    </section>
  );
}

/** 区切りの細い線 */
export const Rule = ({ className }: { className?: string }) => <div className={cx("h-px bg-hair", className)} />;

/** 小さな注記（画面案 .fnote） */
export const Note = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <p className={cx("mt-1.5 text-[11px] leading-relaxed text-ink-3", className)}>{children}</p>
);
