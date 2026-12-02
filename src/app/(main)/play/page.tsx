"use client";

import { Suspense } from "react";
import { PachiPage } from "@/minigame/PachiPage";

// PachiPage は ?tab=prize を読む（useSearchParams）ので Suspense で包む
export default function PlayPage() {
  return (
    <Suspense>
      <PachiPage />
    </Suspense>
  );
}
