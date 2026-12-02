"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoardEditScreen } from "@/screens/me/BoardEditScreen";

// 名刺のボード（画面案 E01）。古いリンク ?tab=profile / top3 / account はそれぞれの画面へ
const MOVED: Record<string, string> = { profile: "/me/profile", top3: "/me/top3", account: "/me/account" };

export default function EditPage() {
  const router = useRouter();
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && MOVED[t]) {
      setTo(MOVED[t]);
      router.replace(MOVED[t]);
    }
  }, [router]);
  return to ? null : <BoardEditScreen />;
}
