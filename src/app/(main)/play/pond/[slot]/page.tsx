"use client";

import { useParams } from "next/navigation";
import { PondScreen } from "@/screens/play/PondScreen";

export default function Page() {
  const { slot } = useParams<{ slot: string }>();
  return <PondScreen slot={Number(slot)} />;
}
