"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { claimQuest } from "@/client/mutations";
import { useQuests } from "@/client/queries";

/** はじめてのクエスト（画面案 N01）。次の1件だけを見せ、残りは開いて見る。全部受け取ったら表示しない */
export function QuestPanel() {
  const quests = useQuests(true);
  const [all, setAll] = useState(false);
  const list = quests.data;
  if (!list) return null;
  const remaining = list.filter((q) => !q.claimed);
  if (remaining.length === 0) return null;
  const claimed = list.length - remaining.length;
  const next = remaining.find((q) => q.done) ?? remaining[0];
  const shown = all ? list : [next];

  return (
    <section className="mt-6">
      <div className="mb-1 flex items-baseline justify-between">
        <h2 className="figure text-lg">はじめてのクエスト</h2>
        <span className="text-xs text-ink-3">
          {claimed} / {list.length}
        </span>
      </div>
      <ul>
        {shown.map((q) => (
          <li key={q.code} className="flex items-center gap-3.5 border-t border-line py-3.5 first:border-t-0">
            <span
              className={`flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full border-[1.4px] text-[11px] ${q.claimed ? "border-ink bg-ink text-surface" : "border-ink-3"}`}
            >
              {q.claimed && "✓"}
            </span>
            <span className={`flex-1 text-sm ${q.claimed ? "text-ink-3 line-through" : q === next ? "font-semibold" : ""}`}>{q.title}</span>
            {q.done && !q.claimed ? (
              <ActionForm action={claimQuest} className="flex flex-col items-end">
                <input type="hidden" name="code" value={q.code} />
                <button type="submit" className="btn-pill bg-primary text-on-primary">
                  +{q.points}pt 受け取る
                </button>
              </ActionForm>
            ) : (
              <span className="figure text-sm">
                +{q.points}
                <small className="ml-px font-sans text-[11px] font-normal text-ink-3">pt</small>
              </span>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setAll((v) => !v)} className="block w-full border-t border-line pt-2.5 text-left text-xs text-ink-3">
        {all ? "閉じる ▴" : `のこり${remaining.length - 1}件と、達成した${claimed}件を見る ▾`}
      </button>
    </section>
  );
}
