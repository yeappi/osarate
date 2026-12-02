"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loading } from "@/components/Loading";
import { DEXES } from "@/config/app";
import { useDex, useMe } from "@/client/queries";
import { DexGrid, DexProgress } from "@/features/dex/DexGrid";

// 図鑑（画面案 D01）：メイン／精鋭の切り替え、収集率、マス
export default function MyDexPage() {
  const { slug } = useParams<{ slug: string }>();
  const dex = DEXES.find((d) => d.slug === slug);
  const me = useMe();
  const entries = useDex(me.data?.userId ?? null, slug);
  if (!dex) return <p className="py-10 text-center text-sm text-sub">図鑑が見つかりません</p>;

  return (
    <>
      <nav className="seg" aria-label="図鑑の切り替え">
        {DEXES.map((d) => (
          <Link key={d.slug} href={`/dex/${d.slug}`} className={d.slug === slug ? "on" : undefined}>
            {d.name.replace(/図鑑$/, "")}
          </Link>
        ))}
      </nav>
      {!entries.data ? (
        <Loading error={entries.error} />
      ) : (
        <>
          <DexProgress owned={entries.data.filter((e) => e.owned).length} total={entries.data.length} />
          <DexGrid entries={entries.data} mode="self" />
        </>
      )}
    </>
  );
}
