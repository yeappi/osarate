"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { PlayScreen } from "@/screens/play/PlayScreen";

// 古いリンク /play?tab=prize は景品交換所へ
function Play() {
  const toPrize = useSearchParams().get("tab") === "prize";
  const router = useRouter();
  useEffect(() => {
    if (toPrize) router.replace("/play/prizes");
  }, [toPrize, router]);
  return toPrize ? null : <PlayScreen />;
}

export default function PlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}
