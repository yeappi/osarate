"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { saveProfileBg } from "@/client/mutations";
import { useMe, useSetting, useShowcase, useStickers } from "@/client/queries";
import { Avatar, Button, Loading } from "@/ui";
import { StickerEditor } from "../book/StickerEditor";

/**
 * 名刺をととのえる（画面案 E01・E01m・E01f）：名刺のボードに、持っているシールを飾る。
 * 「保存」までは手元だけで変わる（シールは保管・シール帳から消えない）。名前に重なると薄く見える
 */
export function BoardEditScreen() {
  const router = useRouter();
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const showcase = useShowcase(uid);
  const opened = useStickers(uid, "opened");
  const canvasQ = useSetting<{ w: number; h: number }>("profile_bg_canvas");
  const maxQ = useSetting<number>("profile_bg_max");
  const [add, setAdd] = useState<string | null>(null);
  useEffect(() => setAdd(new URLSearchParams(window.location.search).get("add")), []);

  const p = me.data?.profile;
  if (!p || !showcase.data || !opened.data) return <Loading error={me.error ?? showcase.error ?? opened.error} />;
  const canvas = canvasQ.data ?? { w: 360, h: 480 };
  const candidates = opened.data.map((s) => ({ sticker_id: s.id, name: s.type.name, image_path: s.type.image_path, w: s.type.width, h: s.type.height }));

  return (
    <StickerEditor
      title="名刺をととのえる"
      canvas={canvas}
      color="#ffffff"
      initial={showcase.data.background.map((b) => ({ ...b, page: 1 }))}
      candidates={candidates}
      max={maxQ.data ?? 20}
      layers
      initialPick={add}
      trayTitle="名刺に飾る"
      emptyTray={
        <>
          <b className="mb-2.5 block text-ink">飾れるシールがまだありません</b>
          <Button href="/bag">未開封を開ける</Button>
        </>
      }
      overlay={(scale) => (
        // 名前と数字（重なると薄く見える目安）
        <div className="pointer-events-none absolute inset-x-0 top-[30%] z-0 flex flex-col items-center opacity-90" style={{ transform: `scale(${Math.min(1, scale * 1.1)})`, transformOrigin: "top center" }}>
          <Avatar name={p.display_name} url={p.avatar_url} size={72} ring="card" />
          <b className="mt-3 font-figure text-[24px] font-semibold">{p.display_name}</b>
          <span className="text-xs text-ink-2">@{p.handle}</span>
        </div>
      )}
      onCancel={() => router.back()}
      onSave={async (items, last) => {
        const r = await saveProfileBg(items);
        if (!r?.ok) return r?.message ?? "保存できませんでした";
        router.push(last ? `/me?hl=${last.sticker_id}` : "/me");
        return null;
      }}
    />
  );
}
