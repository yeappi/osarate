"use client";

import { useParams } from "next/navigation";
import { CatsScreen } from "@/screens/play/CatsScreen";

export default function Page() {
  const { slot } = useParams<{ slot: string }>();
  return <CatsScreen slot={Number(slot)} />;
}
