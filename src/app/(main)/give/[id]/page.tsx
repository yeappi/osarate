"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { GiveScreen } from "@/screens/gift/GiveScreen";

export default function GivePage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Suspense>
      <GiveScreen id={id} />
    </Suspense>
  );
}
