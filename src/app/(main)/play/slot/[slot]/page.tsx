"use client";

import { useParams } from "next/navigation";
import { SlotScreen } from "@/screens/play/SlotScreen";

export default function Page() {
  const { slot } = useParams<{ slot: string }>();
  return <SlotScreen slot={Number(slot)} />;
}
