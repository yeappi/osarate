"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe, useProfileByHandle } from "@/client/queries";
import { DexScreen } from "@/screens/dex/DexScreen";
import { Loading } from "@/ui";

// 他人の図鑑。自分の図鑑なら /dex へ
export default function UserDexPage() {
  const { handle, slug } = useParams<{ handle: string; slug: string }>();
  const router = useRouter();
  const profile = useProfileByHandle(decodeURIComponent(handle));
  const me = useMe();
  const p = profile.data ?? null;
  useEffect(() => {
    if (p && me.data?.userId === p.user_id) router.replace(`/dex/${slug}`);
  }, [p, me.data, slug, router]);
  if (!p) return <Loading error={profile.data === null ? "ユーザーが見つかりません" : profile.error} />;
  return <DexScreen slug={slug} owner={p} />;
}
