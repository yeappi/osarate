"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/domain/action";
import { cx } from "./cx";

/**
 * 入力の多い画面（運営など）向けの、そのまま送るフォーム。中の <input name> を FormData にして送る。
 * 冪等キー（requestId）をつけ、成功したら新しいキーにする。結果の文を下に出す
 * ふつうの画面は useAction を使う
 */
export function Form({ action, children, submitLabel, confirm, className, onDone }: { action: (fd: FormData) => Promise<ActionState>; children?: React.ReactNode; submitLabel?: string; confirm?: string; className?: string; onDone?: (r: ActionState) => void }) {
  const [state, setState] = useState<ActionState>(null);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();
  return (
    <form
      className={cx("flex flex-wrap items-center gap-2", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await action(fd);
          setState(r);
          if (r?.ok) setKey(crypto.randomUUID());
          onDone?.(r);
        });
      }}
    >
      <input type="hidden" name="requestId" value={key} />
      {children}
      {submitLabel && (
        <button type="submit" disabled={pending} className="inline-flex h-8 items-center rounded-full bg-primary px-3.5 text-[13px] font-semibold text-on-primary disabled:opacity-40">
          {pending ? "…" : submitLabel}
        </button>
      )}
      {state && <p className={cx("w-full text-xs", state.ok ? "text-ok" : "text-err")}>{state.message}</p>}
    </form>
  );
}

/** フォームの中の素の入力欄（運営など） */
export const inputCls = "h-10 rounded-m bg-fill px-3 text-sm text-ink outline-none placeholder:text-ink-3";
