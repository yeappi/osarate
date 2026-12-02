import Link from "next/link";
import { StickerArt } from "@/ui";

// ログイン・新規登録・パスワード再設定の枠（画面案 A01・A03・A05）：上にシールを散らし、名前、入力欄
const HERO = [
  { p: "/stickers/legend_crown.webp", l: 44, t: 10, w: 120, r: -8 },
  { p: "/stickers/dream_dd_tarot.png", l: 150, t: 40, w: 72, r: 6 },
  { p: "/stickers/fresh_fr_surf.png", l: 214, t: 20, w: 110, r: 8 },
  { p: "/stickers/legend_perfume.webp", l: 130, t: 92, w: 52, r: -3 },
  { p: "/stickers/pop_pop_medal.png", l: 40, t: 128, w: 52, r: -5 },
  { p: "/stickers/fresh_fr_wave.png", l: 270, t: 116, w: 70, r: -4 },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col px-6 pb-8">
      <div className="relative mx-auto mt-6 h-[200px] w-[340px]" aria-hidden>
        {HERO.map((h) => (
          <StickerArt key={h.p} name="" path={h.p} className="absolute max-h-none max-w-none" style={{ left: h.l - 20, top: h.t, width: h.w, transform: `rotate(${h.r}deg)` }} />
        ))}
      </div>
      <div className="mb-6 text-center">
        <h1 className="font-figure text-[32px] font-semibold tracking-[0.08em]">推されーと</h1>
        <p className="mt-1.5 text-[13px] text-ink-2">シール帳をつくって、名刺で自慢しよう。</p>
      </div>
      {children}
      <p className="mt-auto pt-10 text-center text-[11px] text-ink-3">
        <Link href="/terms">利用規約</Link>・<Link href="/privacy">プライバシーポリシー</Link>
      </p>
    </main>
  );
}
