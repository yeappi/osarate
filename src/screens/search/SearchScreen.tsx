"use client";

import { useState } from "react";
import { useFollowerCounts, useFollowing, useMe, useNewProfiles, useRanking, useSearch } from "@/client/queries";
import { RANKING_PERIODS } from "@/config/app";
import { formatNum } from "@/domain/format";
import { Screen } from "@/shell/Screen";
import { Avatar, Chips, Empty, Figure, Icon, Loading, Row, SectionHead, TextTabs } from "@/ui";

type Who = { user_id: string; handle: string; display_name: string; avatar_url?: string | null };
const HEAD: Record<string, string> = { day: "今日", week: "今週", month: "今月", all: "累計" };

/** 探す（画面案 N03・N03s・N06・N07）：検索、魅力値／応援力のランキング、フォロー中 */
export function SearchScreen() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState<"charm" | "support" | "new" | "following">("charm");
  const [period, setPeriod] = useState<string>("week");

  return (
    <Screen title="探す">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQ(input.trim());
        }}
        className="flex h-11 items-center gap-2.5 rounded-full bg-fill px-4 text-ink-3"
      >
        <Icon name="search" size={18} />
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (!e.target.value) setQ("");
          }}
          placeholder="名前・@ハンドルで探す"
          enterKeyHint="search"
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-sm placeholder:text-ink-3"
        />
      </form>

      {q ? (
        <Results q={q} />
      ) : (
        <>
          <Chips
            className="mb-1.5 mt-3.5"
            items={[
              { value: "charm", label: "魅力値" },
              { value: "support", label: "応援力" },
              { value: "new", label: "新しい名刺" },
              { value: "following", label: "フォロー中" },
            ]}
            value={chip}
            onChange={setChip}
          />
          {chip === "following" ? (
            <Following uid={uid} />
          ) : chip === "new" ? (
            <NewCards />
          ) : (
            <section className="mt-3.5">
              <SectionHead title={`${HEAD[period]}のランキング`} aside={<TextTabs items={RANKING_PERIODS.map((p) => ({ value: p.key, label: p.label }))} value={period} onChange={setPeriod} />} />
              <Ranking metric={chip} period={period} me={uid} />
            </section>
          )}
        </>
      )}
    </Screen>
  );
}

const Person = ({ p, n, value, me, followers }: { p: Who; n?: number; value?: number; me?: boolean; followers?: number }) => (
  <Row
    href={`/u/${p.handle}`}
    className={me ? "bleed gutter bg-fill" : undefined}
    lead={
      <>
        {n !== undefined && <span className="figure w-[22px] text-center text-[17px]">{n}</span>}
        <Avatar name={p.display_name} url={p.avatar_url} />
      </>
    }
    title={
      <>
        {p.display_name}
        {me && <small className="ml-1.5 text-[11px] font-normal text-ink-3">あなた</small>}
      </>
    }
    sub={followers === undefined ? `@${p.handle}` : `@${p.handle}・フォロワー ${formatNum(followers)}`}
    trail={value !== undefined && <Figure>{formatNum(value)}</Figure>}
  />
);

function Results({ q }: { q: string }) {
  const users = useSearch(q);
  const counts = useFollowerCounts((users.data ?? []).map((u) => u.user_id));
  if (!users.data) return <Loading error={users.error} />;
  if (users.data.length === 0) return <Empty title="見つかりませんでした" body="名前や @ハンドルを、もう一度たしかめてください。" />;
  return (
    <section className="mt-[18px]">
      <SectionHead title={`「${q}」の結果`} aside={`${users.data.length}人`} />
      {users.data.map((u) => (
        <Person key={u.user_id} p={u} followers={counts.data?.[u.user_id]} />
      ))}
    </section>
  );
}

function Following({ uid }: { uid: string | null }) {
  const users = useFollowing(uid);
  const counts = useFollowerCounts((users.data ?? []).map((u) => u.user_id));
  if (!users.data) return <Loading error={users.error} />;
  if (users.data.length === 0) return <Empty title="まだ誰もフォローしていません" body="ランキングや検索から、気になる名刺を見つけよう。" />;
  return (
    <section className="mt-3.5">
      {users.data.map((u) => (
        <Person key={u.user_id} p={u} followers={counts.data?.[u.user_id]} />
      ))}
    </section>
  );
}

function NewCards() {
  const users = useNewProfiles(true);
  if (!users.data) return <Loading error={users.error} />;
  return (
    <section className="mt-3.5">
      <SectionHead title="新しい名刺" aside="最近はじめた人" />
      {users.data.map((u) => (
        <Person key={u.user_id} p={u} followers={u.followers} />
      ))}
    </section>
  );
}

function Ranking({ metric, period, me }: { metric: string; period: string; me: string | null }) {
  const rows = useRanking(metric, period, me);
  const counts = useFollowerCounts((rows.data ?? []).filter((r) => r.rnk <= 100).map((r) => r.user_id));
  if (!rows.data) return <Loading error={rows.error} />;
  if (rows.data.length === 0) return <Empty title="まだランキングがありません" body="シールを贈ったり、もらったりすると載ります。" />;
  const mine = rows.data.find((r) => r.user_id === me);
  return (
    <>
      {rows.data
        .filter((r) => r.rnk <= 100)
        .map((r) => (
          <Person key={r.user_id} p={r} n={r.rnk} value={r.value} me={r.user_id === me} followers={counts.data?.[r.user_id]} />
        ))}
      {mine && mine.rnk > 100 && (
        <div className="fixed inset-x-0 bottom-[calc(64px+max(20px,env(safe-area-inset-bottom)))] z-20 mx-auto flex max-w-[430px] items-center gap-3 border-t border-hair bg-paper-2 px-5 py-2.5">
          <span className="figure w-[22px] text-center">{mine.rnk}</span>
          <Avatar name={mine.display_name} size={34} />
          <div className="flex-1">
            <b className="block text-[13px]">{mine.display_name}</b>
            <span className="text-[11px] text-ink-3">あなた</span>
          </div>
          <Figure>{formatNum(mine.value)}</Figure>
        </div>
      )}
    </>
  );
}
