import Link from "next/link";
import { Icon } from "./Icon";
import { cx } from "./cx";

/**
 * 一覧の1行（画面案 .rank .gift .mach .prize .quest .dex-row .rowlink の共通形）。
 * 左（lead）・題と小さな説明（title・sub）・右（trail）。行と行の間は細い線
 */
export function Row({
  lead,
  title,
  sub,
  trail,
  chevron,
  href,
  onClick,
  dense,
  className,
}: {
  lead?: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  trail?: React.ReactNode;
  chevron?: boolean;
  href?: string;
  onClick?: () => void;
  dense?: boolean;
  className?: string;
}) {
  const cls = cx("flex w-full items-center gap-3 border-t border-hair text-left first:border-t-0", dense ? "py-[9px]" : "py-3", className);
  const body = (
    <>
      {lead}
      <div className="min-w-0 flex-1">
        <b className="block truncate text-sm font-semibold">{title}</b>
        {sub && <span className="block text-xs text-ink-3">{sub}</span>}
      </div>
      {trail}
      {chevron && <Icon name="chev" size={18} className="flex-none text-ink-3" />}
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  return <div className={cls}>{body}</div>;
}

/** 行の右に置く明朝の数字 */
export const Figure = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cx("figure text-[15px]", className)}>{children}</span>;
