"use client";

import { useParams } from "next/navigation";
import { DexScreen } from "@/screens/dex/DexScreen";

export default function MyDexPage() {
  const { slug } = useParams<{ slug: string }>();
  return <DexScreen slug={slug} />;
}
