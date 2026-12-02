"use client";

import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { signUpAction } from "@/server/services/auth";

// 新規登録（画面案 A03）。ID・パスワード・ニックネームだけの登録は第3回（DB変更）で入れる。いまはメールアドレス
export default function SignUpPage() {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-[13px] text-sub">メールアドレスとパスワードで登録します。</p>
      <ActionForm action={(fd) => signUpAction(null, fd)} submitLabel="はじめる" className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-3">メールアドレス</span>
          <input name="email" type="email" required className="input" autoComplete="email" />
        </label>
        <label className="mb-2 flex flex-col gap-1.5">
          <span className="text-xs text-ink-3">パスワード（8文字以上）</span>
          <input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
        </label>
      </ActionForm>
      <p className="fnote text-center">
        登録すると、<Link href="/terms" className="underline">利用規約</Link>と<Link href="/privacy" className="underline">プライバシーポリシー</Link>に同意したものとみなします。
      </p>
      <Link href="/login" className="mt-4 text-center text-[13px] text-sub">
        アカウントがある方は <b className="text-ink">ログイン</b>
      </Link>
    </div>
  );
}
