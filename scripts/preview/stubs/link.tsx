import type { ReactNode } from "react";
export default function Link({ href, children, prefetch: _p, replace: _r, scroll: _s, ...p }: { href: string; children?: ReactNode; [k: string]: unknown }) {
  return <a href={String(href)} {...(p as object)}>{children}</a>;
}
