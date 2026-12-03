"use client";

import { useMe } from "@/client/queries";
import { Screen } from "@/shell/Screen";
import { Loading, cx } from "@/ui";

/** 運営の画面の枠。運営でなければ「権限がありません」（権限は DB 関数側でも確かめている） */
export function AFrame({ title, back = "/admin", children }: { title: string; back?: string; children: React.ReactNode }) {
  const me = useMe();
  const w = me.data?.wallet;
  return (
    <Screen title={title} back={back} balance="none">
      {!w ? <Loading error={me.error} /> : !w.is_admin ? <p className="text-sm text-ink-2">権限がありません</p> : children}
    </Screen>
  );
}

const inp = "h-12 w-full rounded-m bg-fill px-3.5 text-[15px] text-ink outline-none placeholder:text-ink-3";
const lab = "mb-1.5 mt-3.5 block text-[11px] text-ink-3";

/** 名前つきの入力欄（画面案 M02〜M06）。name をそのまま FormData に入れる */
export function AField({ label, className, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cx("block", className)}>
      <span className={lab}>{label}</span>
      <input {...p} className={inp} />
    </label>
  );
}

export function ASelect({ label, options, className, ...p }: { label: string; options: [string, string][] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={cx("block", className)}>
      <span className={lab}>{label}</span>
      <select {...p} className={inp}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/** スイッチの行（画面案の右のトグル）。checkbox の見た目だけスイッチにする */
export function AToggle({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-center justify-between border-b border-hair py-3.5 text-sm">
      {label}
      <input type="checkbox" {...p} className="peer sr-only" />
      <span className="relative h-[26px] w-[44px] rounded-full bg-fill transition after:absolute after:left-[3px] after:top-[3px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-ink peer-checked:after:translate-x-[18px]" />
    </label>
  );
}

export const Pair = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-2.5">{children}</div>;

export const SaveButton = ({ label = "保存" }: { label?: string }) => (
  <button type="submit" className="mt-6 flex h-[52px] w-full items-center justify-center rounded-l bg-primary text-[15px] font-semibold text-on-primary shadow-primary">
    {label}
  </button>
);

/** 運営のフォームは縦に積む */
export const STACK = "block!";
