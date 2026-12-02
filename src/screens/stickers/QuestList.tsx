"use client";

import Link from "next/link";
import { useState } from "react";
import { claimQuest } from "@/client/mutations";
import { useQuests, type Quest } from "@/client/queries";
import { Button, Icon, Section, cx, useAction, useToast } from "@/ui";

// クエストごとの行き先
const GO: Record<string, string> = {
  starter: "/starter",
  bio: "/me/profile",
  open: "/bag",
  place: "/me/edit",
  top3: "/me/top3",
  buy: "/shop",
  follow: "/search",
  give: "/gifts",
  exchange: "/play/prizes",
};

/** はじめてのクエスト（画面案 N01）。次の1件だけ見せ、残りは開いて見る。全部受け取ったら出さない */
export function QuestList() {
  const quests = useQuests(true);
  const [all, setAll] = useState(false);
  const list = quests.data;
  if (!list) return null;
  const left = list.filter((q) => !q.claimed);
  if (left.length === 0) return null;
  const claimed = list.length - left.length;
  const next = left.find((q) => q.done) ?? left[0];

  return (
    <Section title="はじめてのクエスト" aside={`${claimed} / ${list.length}`}>
      {(all ? list : [next]).map((q) => (
        <QuestRow key={q.code} q={q} next={q === next} />
      ))}
      <button type="button" onClick={() => setAll((v) => !v)} className="block w-full border-t border-hair pt-2.5 text-left text-xs text-ink-3">
        {all ? "閉じる ▴" : `のこり${left.length - 1}件と、達成した${claimed}件を見る ▾`}
      </button>
    </Section>
  );
}

function QuestRow({ q, next }: { q: Quest; next: boolean }) {
  const claim = useAction(claimQuest);
  const toast = useToast();
  const check = (
    <span className={cx("grid h-[22px] w-[22px] flex-none place-items-center rounded-full border-[1.4px]", q.claimed ? "border-ink bg-ink text-surface" : "border-ink-3")}>
      {q.claimed && <Icon name="check" size={14} />}
    </span>
  );
  const points = (
    <span className="figure text-sm">
      +{q.points}
      <small className="ml-px font-text text-[11px] font-normal text-ink-3">pt</small>
    </span>
  );
  const title = (
    <span className={cx("flex-1 text-sm", q.claimed && "text-ink-3 line-through decoration-hair", next && !q.claimed && "font-semibold")}>
      {q.title}
      {q.code === "exchange" && !q.claimed && <small className="block text-[11px] font-normal text-ink-3">メールの登録が要ります</small>}
    </span>
  );
  const cls = "flex items-center gap-3.5 border-t border-hair py-3.5 first:border-t-0";
  if (q.done && !q.claimed)
    return (
      <div className={cls}>
        {check}
        {title}
        <Button
          size="sm"
          disabled={claim.pending}
          onClick={async () => {
            const r = await claim.run({ code: q.code });
            toast(r?.message ?? "受け取りました");
          }}
        >
          +{q.points}pt 受け取る
        </Button>
      </div>
    );
  if (q.claimed || !GO[q.code])
    return (
      <div className={cls}>
        {check}
        {title}
        {points}
      </div>
    );
  return (
    <Link href={GO[q.code]} className={cls}>
      {check}
      {title}
      {points}
      {next && <Icon name="chev" size={16} className="-ml-1.5 text-ink-3" />}
    </Link>
  );
}
