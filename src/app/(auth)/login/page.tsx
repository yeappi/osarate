"use client";

import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { signInAction } from "@/server/services/auth";

// ログイン（画面案 A01）：ID とパスワード。メールで登録した人はメールアドレスでも入れる
export default function LoginPage() {
  return (
    <div className="flex flex-col gap-4">
      <ActionForm action={(fd) => signInAction(null, fd)} submitLabel="ログイン" className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-3">ID（メールで登録した方はメールアドレス）</span>
          <input name="id" required className="input" autoComplete="username" autoCapitalize="none" spellCheck={false} />
        </label>
        <label className="mb-2 flex flex-col gap-1.5">
          <span className="text-xs text-ink-3">パスワード</span>
          <input name="password" type="password" required className="input" autoComplete="current-password" />
        </label>
      </ActionForm>
      <Link href="/reset" className="text-center text-[13px] text-sub">
        パスワードを忘れたら
      </Link>
      <Link href="/signup" className="mt-4 text-center text-[13px] text-sub">
        はじめての方は <b className="text-ink">新規登録</b>
      </Link>
    </div>
  );
}
