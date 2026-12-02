"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { PachiPage } from "@/minigame/PachiPage";

// 遊び場（画面案 Y01）。古いリンク /play?tab=prize は景品交換所へ
function Play() {
  const params = useSearchParams();
  const router = useRouter();
  const toPrize = params.get("tab") === "prize";
  useEffect(() => {
    if (toPrize) router.replace("/play/prizes");
  }, [toPrize, router]);
  return toPrize ? null : <PachiPage />;
}

export default function PlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}
