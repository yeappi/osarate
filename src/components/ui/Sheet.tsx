"use client";

import { useEffect } from "react";

// 下から出るシート。背景を押すか Esc で閉じる。中身はそのまま children に書く
// 使う場面：選ぶ（相手・量）、詳細を見る、結果を見せる。確認だけなら Confirm を使う
export function Sheet({
  open,
  onClose,
  title,
  children,
  tall = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  tall?: boolean;
}) {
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
        className={`absolute inset-x-0 bottom-0 mx-auto max-w-md overflow-y-auto rounded-t-[22px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_30px_rgba(0,0,0,0.12)] ${tall ? "h-[88dvh]" : "max-h-[88dvh]"}`}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-fill" />
        {title && <h2 className="mb-3 text-center text-[17px] font-semibold">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
