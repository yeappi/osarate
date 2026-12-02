"use client";

import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/Loading";
import { Chips, Empty } from "@/components/ui";
import { RANKING_PERIODS } from "@/config/app";
import { useFollowing, useMe, useRanking, useSearch } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { avatarColor } from "@/features/shell/icons";

// 探す（画面案 N03・N06・N07）：検索欄、魅力値／応援力／フォロー中のチップ、ランキングの行
// 切り替えは画面内の状態で行う（URL を変えないのでサーバー待ちが起きない）

type Who = { handle: string; display_name: string; avatar_url?: string | null };

function Avatar({ p, size = 40 }: { p: Who; size?: number }) {
  return (
    <span
      className="figure flex flex-none items-center justify-center overflow-hidden rounded-full text-white"
      style={{ width: size, height: size, fontSize: size * 0.4, background: avatarColor(p.display_name) }}
    >
      {p.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.avatar_url} alt="" className="h-full w-full object-cover" />
      ) : (
        p.display_name.slice(0, 1)
      )}
    </span>
  );
}

function Row({ p, n, value, me }: { p: Who; n?: number; value?: number; me?: boolean }) {
  return (
    <li>
      <Link href={`/u/${p.handle}`} className={`flex items-center gap-3 border-b border-line py-3 ${me ? "-mx-5 bg-fill px-5" : ""}`}>
        {n !== undefined && <span className={`figure w-7 text-center ${n <= 3 ? "text-lg" : "text-sm text-sub"}`}>{n}</span>}
        <Avatar p={p} />
        <div className="min-w-0 flex-1">
          <b className="block truncate text-sm font-semibold">
            {p.display_name}
            {me && <span className="ml-1.5 text-[11px] font-normal text-ink-3">あなた</span>}
          </b>
          <span className="text-xs text-ink-3">@{p.handle}</span>
        </div>
        {value !== undefined && <span className="figure text-[15px] tabular-nums">{formatNum(value)}</span>}
      </Link>
    </li>
  );
}

export default function SearchPage() {
  const me = useMe();
  const userId = me.data?.userId ?? null;
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState<"charm" | "support" | "following">("charm");
  const [period, setPeriod] = useState<string>("week");

  return (
    <div>
      <form
        className="flex h-11 items-center gap-2.5 rounded-m bg-fill px-3.5 text-ink-3"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(input.trim());
        }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M20 20l-4.2-4.2" />
        </svg>
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (!e.target.value) setQ("");
          }}
          placeholder="名前・@IDで探す"
          enterKeyHint="search"
          className="h-full flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
        />
      </form>

      {q ? (
        <SearchResults q={q} />
      ) : (
        <>
          <div className="mt-3.5">
            <Chips
              items={[
                { value: "charm", label: "魅力値" },
                { value: "support", label: "応援力" },
                { value: "following", label: "フォロー中" },
              ]}
              value={chip}
              onChange={setChip}
            />
          </div>
          {chip === "following" ? (
            <Following userId={userId} />
          ) : (
            <section className="mt-5">
              <div className="mb-1 flex items-baseline justify-between">
                <h2 className="figure text-lg">{chip === "charm" ? "魅力値" : "応援力"}のランキング</h2>
                <div className="flex gap-2.5 text-xs">
                  {RANKING_PERIODS.map((p) => (
                    <button key={p.key} type="button" onClick={() => setPeriod(p.key)} className={p.key === period ? "font-semibold text-ink" : "text-ink-3"}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <Ranking metric={chip} period={period} me={userId} />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SearchResults({ q }: { q: string }) {
  const users = useSearch(q);
  if (!users.data) return <Loading error={users.error} />;
  if (users.data.length === 0) return <Empty title="見つかりませんでした" body="名前や @ID を、もう一度たしかめてください。" />;
  return (
    <section className="mt-4">
      <div className="mb-1 flex items-baseline justify-between">
        <h2 className="figure text-lg">「{q}」の結果</h2>
        <span className="text-xs text-ink-3">{users.data.length}人</span>
      </div>
      <ul>
        {users.data.map((u) => (
          <Row key={u.user_id} p={u} />
        ))}
      </ul>
    </section>
  );
}

function Following({ userId }: { userId: string | null }) {
  const users = useFollowing(userId);
  if (!users.data) return <Loading error={users.error} />;
  if (users.data.length === 0) return <Empty title="まだ誰もフォローしていません" body="ランキングや検索から、気になる名刺を見つけよう。" />;
  return (
    <ul className="mt-3">
      {users.data.map((u) => (
        <Row key={u.user_id} p={u} />
      ))}
    </ul>
  );
}

function Ranking({ metric, period, me }: { metric: string; period: string; me: string | null }) {
  const rows = useRanking(metric, period, me);
  if (!rows.data) return <Loading error={rows.error} />;
  const top = rows.data.filter((r) => r.user_id !== me || r.rnk <= 100);
  const mine = rows.data.find((r) => r.user_id === me);
  if (rows.data.length === 0) return <Empty title="まだランキングがありません" body="シールを贈ったり、もらったりすると載ります。" />;
  return (
    <>
      <ol>
        {top.map((r) => (
          <Row key={r.user_id} p={r} n={r.rnk} value={r.value} me={r.user_id === me} />
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-3">あなたは {mine ? `${mine.rnk}位（${formatNum(mine.value)}）` : "圏外"}</p>
    </>
  );
}
