"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ItemScreen } from "@/screens/shop/ItemScreen";

// SHOP の品物（/shop/item?id=3）。番号を URL の後ろに付けて、ページは前もって作っておく
function Item() {
  return <ItemScreen id={Number(useSearchParams().get("id"))} />;
}

export default function ShopItemPage() {
  return (
    <Suspense>
      <Item />
    </Suspense>
  );
}
