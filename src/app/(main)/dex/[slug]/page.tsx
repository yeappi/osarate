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
    <div>
      <nav className="-mx-5 mb-4 flex gap-6 border-b border-line px-5" aria-label="図鑑の切り替え">
        {DEXES.map((d) => (
          <Link
            key={d.slug}
            href={`/dex/${d.slug}`}
            className={`relative py-2.5 text-sm ${d.slug === slug ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded after:bg-primary" : "text-ink-3"}`}
          >
            {d.name}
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
    </div>
  );
}
