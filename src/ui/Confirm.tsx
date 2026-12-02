"use client";

import { cx } from "./cx";

/** 取り消せない操作の前の確認。題・説明・2つのボタンだけ */
export function Confirm({
  open,
  title,
  body,
  okLabel,
  cancelLabel = "やめる",
  danger,
  busy,
  onOk,
  onCancel,
}: {
  open: boolean;
  title: React.ReactNode;
  body?: React.ReactNode;
  okLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onOk: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8" role="alertdialog" aria-modal="true">
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative w-full max-w-[330px] rounded-[18px] bg-surface p-5 text-center shadow-xl">
        <b className="block text-base">{title}</b>
        {body && <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{body}</p>}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onCancel} className="h-[46px] rounded-m bg-fill text-sm font-semibold">
            {cancelLabel}
          </button>
          <button type="button" onClick={onOk} disabled={busy} className={cx("h-[46px] rounded-m text-sm font-semibold disabled:opacity-50", danger ? "bg-err text-white" : "bg-primary text-on-primary")}>
            {busy ? "…" : okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
