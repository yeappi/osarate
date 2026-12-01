"use client";

// 取り消せない操作の前の確認。題・説明・2つのボタンだけ。押した側は呼び出し元が処理する
export function Confirm({
  open,
  title,
  body,
  okLabel,
  cancelLabel = "やめる",
  danger = false,
  busy = false,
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
      <div className="relative w-full max-w-[330px] rounded-[18px] bg-surface p-5 text-center text-ink shadow-xl">
        <b className="block text-[16px]">{title}</b>
        {body && <div className="mt-2 text-[13px] leading-relaxed text-sub">{body}</div>}
        <div className="mt-5 flex gap-2.5">
          <button type="button" className="btn-sub flex-1" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`flex h-[46px] flex-1 items-center justify-center rounded-m text-sm font-semibold transition active:scale-[0.98] disabled:opacity-40 ${danger ? "bg-accent-soft text-accent-ink" : "bg-primary text-on-primary"}`}
            onClick={onOk}
            disabled={busy}
          >
            {busy ? "…" : okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
