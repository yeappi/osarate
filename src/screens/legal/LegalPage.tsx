import Link from "next/link";

/** 規約などの読み物ページの枠 */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[430px] px-6 pb-12 pt-10 text-sm leading-relaxed">
      <p className="mb-6 rounded-xl bg-fill px-3.5 py-2.5 text-xs text-ink-2">この文書は公開前の下書きです。内容は専門家の確認を経て確定します。</p>
      <h1 className="font-figure text-[26px] font-semibold tracking-[0.04em]">{title}</h1>
      <p className="mt-1 text-xs text-ink-3">最終更新：{updated}</p>
      <div className="mt-6 space-y-4 [&_h2]:mt-8 [&_h2]:font-figure [&_h2]:text-base [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      <p className="mt-10 flex gap-3 text-xs text-ink-2">
        <Link href="/terms">利用規約</Link>
        <Link href="/privacy">プライバシーポリシー</Link>
        <Link href="/">トップへ</Link>
      </p>
    </main>
  );
}
