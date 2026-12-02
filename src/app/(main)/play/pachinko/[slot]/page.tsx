"use client";

import { useParams } from "next/navigation";
import { PachinkoScreen } from "@/screens/play/PachinkoScreen";

export default function Page() {
  const { slot } = useParams<{ slot: string }>();
  return <PachinkoScreen slot={Number(slot)} />;
}
