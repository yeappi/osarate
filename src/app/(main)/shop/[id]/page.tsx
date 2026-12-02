"use client";

import { useParams } from "next/navigation";
import { ItemScreen } from "@/screens/shop/ItemScreen";

export default function ShopItemPage() {
  const { id } = useParams<{ id: string }>();
  return <ItemScreen id={Number(id)} />;
}
