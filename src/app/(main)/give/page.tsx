"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { GiveScreen } from "@/screens/gift/GiveScreen";

// 贈る（/give?id=…&kind=gift|present）。番号を URL の後ろに付けて、ページは前もって作っておく
function Give() {
  return <GiveScreen id={useSearchParams().get("id") ?? ""} />;
}

export default function GivePage() {
  return (
    <Suspense>
      <Give />
    </Suspense>
  );
}
