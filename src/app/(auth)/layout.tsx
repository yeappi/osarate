import Link from "next/link";

// ログイン・新規登録・パスワード再設定の枠（画面案 A01・A03・A05）：上に名前、白地に入力欄と墨のボタン
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth mx-auto flex min-h-dvh max-w-sm flex-col px-6 pb-8 pt-[12vh]">
      <div className="mb-10 text-center">
        <div className="figure text-[34px] tracking-[0.08em]">推されーと</div>
        <p className="mt-2 text-[13px] text-sub">シールを集めて、貼って、贈り合う</p>
      </div>
      {children}
      <p className="mt-auto pt-10 text-center text-[11px] text-ink-3">
        <Link href="/terms">利用規約</Link>・<Link href="/privacy">プライバシーポリシー</Link>
      </p>
    </main>
  );
}
