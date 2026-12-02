"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/Loading";
import { DEXES } from "@/config/app";
import { useDex, useMe, useProfileByHandle } from "@/client/queries";
import { DexGrid, DexProgress } from "@/features/dex/DexGrid";

// 他人の図鑑。図鑑購入できるシールはその人へギフトできる
export default function UserDexPage() {
  const { handle, slug } = useParams<{ handle: string; slug: string }>();
  const router = useRouter();
  const dex = DEXES.find((d) => d.slug === slug);
  const profile = useProfileByHandle(decodeURIComponent(handle));
  const me = useMe();
  const p = profile.data ?? null;
  const entries = useDex(p?.user_id ?? null, slug);

  useEffect(() => {
    if (p && me.data?.userId === p.user_id) router.replace(`/dex/${slug}`);
  }, [p, me.data, slug, router]);

  if (!dex) return <p className="text-sm">図鑑が見つかりません</p>;
  if (profile.data === undefined) return <Loading error={profile.error} />;
  if (!p) return <p className="text-sm">ユーザーが見つかりません</p>;

  return (
    <div>
      <p className="mb-2 text-[13px] text-sub">
        <Link href={`/u/${p.handle}`} className="font-semibold text-ink">
          {p.display_name}
        </Link>{" "}
        の図鑑。持っていないシールを選んで贈れます。
      </p>
      <nav className="-mx-5 mb-4 flex gap-6 border-b border-line px-5" aria-label="図鑑の切り替え">
        {DEXES.map((d) => (
          <Link
            key={d.slug}
            href={`/u/${p.handle}/dex/${d.slug}`}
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
          {me.data?.userId ? <DexGrid entries={entries.data} mode="gift" giftToHandle={p.handle} /> : <DexGrid entries={entries.data} mode="view" />}
        </>
      )}
    </div>
  );
}
