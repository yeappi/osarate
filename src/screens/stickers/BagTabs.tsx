import { UnderlineTabs } from "@/ui";

/** バッグ・ギフト・保管の切り替え（画面案 .seg を、画面をまたぐリンクで） */
export function BagTabs({ active, sealed, gifts, stock }: { active: "sealed" | "gifts" | "stock"; sealed?: number; gifts?: number; stock?: number }) {
  return (
    <UnderlineTabs
      label="バッグの種類"
      value={active}
      items={[
        { value: "sealed", label: "未開封", count: sealed, href: "/bag" },
        { value: "gifts", label: "ギフト", count: gifts, href: "/gifts" },
        { value: "stock", label: "保管", count: stock, href: "/stickers/storage" },
      ]}
    />
  );
}
