"use client";

import { useEffect } from "react";
import { cx } from "./cx";

/**
 * 下から出るシート（画面案 .rsheet）。背景を押すか Esc で閉じる
 * 使う場面：選ぶ（相手・量）、詳細を見る、結果を見せる。確認だけなら Confirm
 */
export function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose: () => void; title?: React.ReactNode; children: React.ReactNode; tall?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true">
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        className={cx(
          "absolute inset-x-0 bottom-0 mx-auto max-w-[430px] overflow-y-auto rounded-t-[22px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-2 shadow-sheet",
          tall ? "h-[88dvh]" : "max-h-[88dvh]",
        )}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-fill" />
        {title && <h2 className="mb-3 text-center text-[17px] font-semibold">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

/** シールを大きく見せる（詳細シートの上） */
export function SheetHero({ children, label }: { children: React.ReactNode; label?: React.ReactNode }) {
  return (
    <div className="relative grid h-[200px] place-items-center rounded-l bg-tile">
      {children}
      {label && <span className="absolute left-3 top-3 rounded-full bg-surface px-2 py-0.5 text-[11px] text-ink-2">{label}</span>}
    </div>
  );
}
