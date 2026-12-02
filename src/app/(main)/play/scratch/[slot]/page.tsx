"use client";

import { useParams } from "next/navigation";
import { ScratchScreen } from "@/screens/play/ScratchScreen";

export default function Page() {
  const { slot } = useParams<{ slot: string }>();
  return <ScratchScreen slot={Number(slot)} />;
}
