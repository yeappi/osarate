"use client";

import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/Loading";
import { RANKING_PERIODS } from "@/config/app";
import { useFollowing, useMe, useRanking, useSearch } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { avatarColor } from "@/features/shell/icons";

// 探す（画面案 N03・N06・N07）：検索欄、魅力値／応援力／フォロー中のチップ、ランキングの行
// 切り替えは画面内の状態で行う（URL を変えないのでサーバー待ちが起きない）

type Who = { handle: string; display_name: string; avatar_url?: string | null };

function Row({ p, n, value, me }: { p: Who; n?: number; value?: number; me?: boolean }) {
  return (
    <Link className={`rank${me ? " me" : ""}`} href={`/u/${p.handle}`}>
      {n !== undefined && <span className="n">{n}</span>}
      <span className="av" style={{ background: avatarColor(p.display_name), overflow: "hidden" }}>
        {p.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          p.display_name.slice(0, 1)
        )}
      </span>
      <div className="t">
        <b>
          {p.display_name}
          {me && <small style={{ marginLeft: 6, fontSize: 11, fontWeight: 400, color: "var(--ink-3)" }}>あなた</small>}
        </b>
        <span>@{p.handle}</span>
      </div>
      {value !== undefined && <span className="v">{formatNum(value)}</span>}
    </Link>
  );
}

const PERIOD_HEAD: Record<string, string> = { day: "今日", week: "今週", month: "今月", all: "累計" };

const Empty = ({ title, body }: { title: string; body: string }) => (
  <div className="empty-c">
    <b>{title}</b>
    <p>{body}</p>
  </div>
);

export default function SearchPage() {
  const me = useMe();
  const userId = me.data?.userId ?? null;
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState<"charm" | "support" | "following">("charm");
  const [period, setPeriod] = useState<string>("week");
  const periodLabel = RANKING_PERIODS.find((p) => p.key === period)?.label ?? "";

  return (
    <>
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(input.trim());
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M20 20l-4.2-4.2" />
        </svg>
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (!e.target.value) setQ("");
          }}
          placeholder="名前・@ハンドルで探す"
          enterKeyHint="search"
        />
      </form>

      {q ? (
        <SearchResults q={q} />
      ) : (
        <>
          <div className="chips">
            {(
              [
                ["charm", "魅力値"],
                ["support", "応援力"],
                ["following", "フォロー中"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} type="button" className={chip === v ? "on" : undefined} onClick={() => setChip(v)}>
                {l}
              </button>
            ))}
          </div>
          {chip === "following" ? (
            <Following userId={userId} />
          ) : (
            <section style={{ marginTop: 14 }}>
              <div className="sec-h">
                <h2>{PERIOD_HEAD[period] ?? periodLabel}のランキング</h2>
                <span style={{ display: "flex", gap: 10 }}>
                  {RANKING_PERIODS.map((p) => (
                    <button key={p.key} type="button" className={p.key === period ? "on" : undefined} onClick={() => setPeriod(p.key)}>
                      {p.label}
                    </button>
                  ))}
                </span>
              </div>
              <Ranking metric={chip} period={period} me={userId} />
            </section>
          )}
        </>
      )}
    </>
  );
}

function SearchResults({ q }: { q: string }) {
  const users = useSearch(q);
  if (!users.data) return <Loading error={users.error} />;
  if (users.data.length === 0) return <Empty title="見つかりませんでした" body="名前や @ハンドルを、もう一度たしかめてください。" />;
  return (
    <section style={{ marginTop: 18 }}>
      <div className="sec-h">
        <h2>「{q}」の結果</h2>
        <span>{users.data.length}人</span>
      </div>
      {users.data.map((u) => (
        <Row key={u.user_id} p={u} />
      ))}
    </section>
  );
}

function Following({ userId }: { userId: string | null }) {
  const users = useFollowing(userId);
  if (!users.data) return <Loading error={users.error} />;
  if (users.data.length === 0) return <Empty title="まだ誰もフォローしていません" body="ランキングや検索から、気になる名刺を見つけよう。" />;
  return (
    <section style={{ marginTop: 14 }}>
      {users.data.map((u) => (
        <Row key={u.user_id} p={u} />
      ))}
    </section>
  );
}

function Ranking({ metric, period, me }: { metric: string; period: string; me: string | null }) {
  const rows = useRanking(metric, period, me);
  if (!rows.data) return <Loading error={rows.error} />;
  if (rows.data.length === 0) return <Empty title="まだランキングがありません" body="シールを贈ったり、もらったりすると載ります。" />;
  const top = rows.data.filter((r) => r.rnk <= 100);
  const mine = rows.data.find((r) => r.user_id === me);
  return (
    <>
      {top.map((r) => (
        <Row key={r.user_id} p={r} n={r.rnk} value={r.value} me={r.user_id === me} />
      ))}
      {mine && mine.rnk > 100 && (
        <div className="myrank">
          <span className="n">{mine.rnk}</span>
          <span className="av" style={{ background: avatarColor(mine.display_name) }}>
            {mine.display_name.slice(0, 1)}
          </span>
          <div className="t">
            <b>{mine.display_name}</b>
            <span>あなた</span>
          </div>
          <span className="v">{formatNum(mine.value)}</span>
        </div>
      )}
    </>
  );
}
