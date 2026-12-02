import { cx } from "./cx";

/** 入力欄（画面案 .flabel + .inp）。薄いグレーの面、枠線なし */
export function Field({ label, hint, className, ...input }: { label?: string; hint?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cx("block", className)}>
      {label && <span className="mb-1.5 mt-3.5 block text-xs text-ink-2">{label}</span>}
      <input {...input} className="h-12 w-full rounded-m bg-fill px-3.5 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:shadow-[inset_0_0_0_1.5px_var(--t-ink)]" />
      {hint && <span className="mt-1 block text-[11px] text-ink-3">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, className, ...ta }: { label?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={cx("block", className)}>
      {label && <span className="mb-1.5 mt-3.5 block text-xs text-ink-2">{label}</span>}
      <textarea {...ta} className="min-h-24 w-full rounded-m bg-fill px-3.5 py-3 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:shadow-[inset_0_0_0_1.5px_var(--t-ink)]" />
    </label>
  );
}

export function Check({ label, ...input }: { label: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-center gap-2 text-[13px] text-ink-2">
      <input type="checkbox" {...input} className="h-4 w-4 accent-[var(--t-ink)]" />
      {label}
    </label>
  );
}
