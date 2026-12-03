"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe, useStarterOptions, useStickers, useUnreadGifts } from "@/client/queries";
import { BottomNav } from "@/shell/BottomNav";
import { GuestBar } from "@/shell/GuestBar";
import { Loading } from "@/ui";

// ログインが要る画面の枠。中身の上（ヘッダー）は各画面の <Screen> が描く
// ログインしていなくても見られる画面（シェアされた名刺・図鑑・シール帳）
// 下のメニューを出さない画面（全画面で作業する・下に操作の帯がある）
const NO_NAV = /^\/(me\/edit|shop\/item|give\/?$|play\/(cats|scratch|pond|pachinko|slot)\/)/;
const PUBLIC_PATH = /^\/(u\/[^/]+(\/dex\/[^/]+)?|stickers\/books\/[^/]+)\/?$/;

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isPublic = PUBLIC_PATH.test(pathname);
  const me = useMe();
  const signedIn = !!me.data?.profile;
  const starter = useStarterOptions(signedIn);
  const unread = useUnreadGifts(signedIn ? me.data!.userId : null);
  const sealed = useStickers(signedIn ? me.data!.userId : null, "sealed");

  useEffect(() => {
    if (!me.data || !me.fresh) return;
    if (!me.data.userId) {
      if (!isPublic) router.replace("/login");
    } else if (!me.data.profile) router.replace("/welcome");
    else if (starter.data && starter.fresh && !starter.data.chosen) router.replace("/starter");
  }, [me.data, me.fresh, starter.data, starter.fresh, router, isPublic]);

  if (me.data && !me.data.userId && isPublic)
    return (
      <div className="mx-auto min-h-dvh max-w-[430px]">
        <GuestBar />
        {children}
      </div>
    );
  if (!signedIn || !me.data?.wallet) return <Loading error={me.error} />;
  const p = me.data.profile!;
  return (
    <div className="mx-auto min-h-dvh max-w-[430px]">
      {children}
      {!NO_NAV.test(pathname) && <BottomNav me={{ name: p.display_name, avatarUrl: p.avatar_url }} badge={(sealed.data?.length ?? 0) + (unread.data ?? 0)} />}
    </div>
  );
}
