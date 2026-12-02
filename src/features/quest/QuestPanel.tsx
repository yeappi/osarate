"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { claimQuest } from "@/client/mutations";
import { useQuests, type Quest } from "@/client/queries";

// クエストごとの行き先（押すとそこへ行ける）
const GO: Record<string, string> = {
  starter: "/starter",
  login_bonus: "/stickers",
  bio: "/me/edit?tab=profile",
  open: "/bag",
  place: "/me/edit",
  top3: "/me/edit?tab=top3",
  buy: "/shop",
  follow: "/search",
  give: "/gifts",
  exchange: "/play/prizes",
};

const Chev = () => (
  <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

/** はじめてのクエスト（画面案 N01）。次の1件だけを見せ、残りは開いて見る。全部受け取ったら出さない */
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

  const row = (q: Quest) => {
    const note = q.code === "exchange" ? <small style={{ display: "block", fontSize: 11, color: "var(--ink-3)", fontWeight: 400 }}>メールの登録が要ります</small> : null;
    if (q.claimed)
      return (
        <div key={q.code} className="quest done">
          <span className="ck">✓</span>
          <span className="t">{q.title}</span>
          <span className="r">
            +{q.points}
            <small>pt</small>
          </span>
        </div>
      );
    if (q.done)
      return (
        <div key={q.code} className="quest">
          <span className="ck" />
          <span className="t" style={{ fontWeight: 600 }}>
            {q.title}
          </span>
          <ActionForm action={claimQuest} className="">
            <input type="hidden" name="code" value={q.code} />
            <button type="submit" className="btn-ink" style={{ height: 32, padding: "0 14px", fontSize: 13 }}>
              +{q.points}pt 受け取る
            </button>
          </ActionForm>
        </div>
      );
    return (
      <Link key={q.code} className={`quest${q === next ? " go" : ""}`} href={GO[q.code] ?? "/stickers"}>
        <span className="ck" />
        <span className="t">
          {q.title}
          {note}
        </span>
        <span className="r">
          +{q.points}
          <small>pt</small>
        </span>
        {q === next && <Chev />}
      </Link>
    );
  };

  return (
    <section style={{ marginTop: 26 }}>
      <div className="sec-h">
        <h2>はじめてのクエスト</h2>
        <span>
          {claimed} / {list.length}
        </span>
      </div>
      {shown.map(row)}
      <button type="button" className="qmore" style={{ width: "100%", textAlign: "left" }} onClick={() => setAll((v) => !v)}>
        {all ? "閉じる ▴" : `のこり${remaining.length - 1}件と、達成した${claimed}件を見る ▾`}
      </button>
    </section>
  );
}
