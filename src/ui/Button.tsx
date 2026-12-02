import Link from "next/link";
import { cx } from "./cx";

/**
 * ボタン。見た目は kind と size だけで決める（画面案 .btn-big / .btn-ink / .btn-line / .pill）
 * - primary：墨の面（主の操作）  - secondary：薄いグレーの面（副の操作）
 * - size：lg（52px・幅いっぱい）／md（46px）／sm（32px の丸）／xs（28px の丸）
 * href を渡すとリンクになる
 */
type Kind = "primary" | "secondary" | "ghost";
type Size = "lg" | "md" | "sm" | "xs";

const KIND: Record<Kind, string> = {
  primary: "bg-primary text-on-primary shadow-primary",
  secondary: "bg-fill text-ink",
  ghost: "text-ink shadow-hair",
};
const SIZE: Record<Size, string> = {
  lg: "h-[52px] w-full rounded-l text-[15px] tracking-[0.06em]",
  md: "h-[46px] rounded-m px-4 text-sm",
  sm: "h-8 rounded-full px-3.5 text-[13px]",
  xs: "h-7 rounded-full px-[11px] text-[11px]",
};

type Common = { kind?: Kind; size?: Size; className?: string; children: React.ReactNode; /** 押せる親（リンクの行など）の中に置く飾り。span で描く */ decor?: boolean };
type AsButton = Common & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: undefined };
type AsLink = Common & { href: string; onClick?: () => void };

export function Button(props: AsButton | AsLink) {
  const { kind = "primary", size = "md", className, children } = props;
  const cls = cx(
    "inline-flex flex-none items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none",
    KIND[kind],
    SIZE[size],
    className,
  );
  if (props.decor) return <span className={cls}>{children}</span>;
  if (props.href !== undefined)
    return (
      <Link href={props.href} onClick={props.onClick} className={cls}>
        {children}
      </Link>
    );
  const { kind: _k, size: _s, className: _c, children: _ch, decor: _d, type = "button", ...rest } = props as AsButton;
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}

/** 2つのボタンを横に半分ずつ（画面案 .two-btn） */
export function ButtonPair({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("grid grid-cols-2 gap-2.5", className)}>{children}</div>;
}

/** 本文の中の下線リンク */
export function TextLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: React.ReactNode }) {
  const cls = "font-semibold text-ink shadow-[inset_0_-1px_0_currentColor]";
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}
