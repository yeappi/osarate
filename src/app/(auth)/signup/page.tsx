"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { signUpAction, signUpWithIdAction } from "@/server/services/auth";

// 新規登録（画面案 A03）：ニックネーム・ID・パスワードだけ。メールは遊び場で景品と交換するときに登録する
export default function SignUpPage() {
  const [byMail, setByMail] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      {!byMail ? (
        <>
          <p className="text-center text-[13px] text-sub">ID・パスワード・ニックネームだけ。メールはあとで。</p>
          <ActionForm action={(fd) => signUpWithIdAction(null, fd)} submitLabel="はじめる" className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">ニックネーム</span>
              <input name="nickname" required maxLength={30} className="input" autoComplete="nickname" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">ID（英数字と _ で3〜20文字・あとから変えられません）</span>
              <input name="id" required pattern="@?[A-Za-z0-9_]{3,20}" className="input" autoComplete="username" autoCapitalize="none" spellCheck={false} />
            </label>
            <label className="mb-2 flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">パスワード（8文字以上）</span>
              <input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
            </label>
          </ActionForm>
          <p className="fnote text-center">メールアドレスは、遊び場で景品と交換するときに登録します。</p>
        </>
      ) : (
        <>
          <p className="text-center text-[13px] text-sub">メールアドレスとパスワードで登録します。</p>
          <ActionForm action={(fd) => signUpAction(null, fd)} submitLabel="登録する" className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">メールアドレス</span>
              <input name="email" type="email" required className="input" autoComplete="email" />
            </label>
            <label className="mb-2 flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">パスワード（8文字以上）</span>
              <input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
            </label>
          </ActionForm>
        </>
      )}
      <button type="button" className="text-center text-xs text-ink-3 underline underline-offset-4" onClick={() => setByMail((v) => !v)}>
        {byMail ? "IDで登録する" : "メールアドレスで登録する"}
      </button>
      <p className="fnote text-center">
        登録すると、<Link href="/terms" className="underline">利用規約</Link>と<Link href="/privacy" className="underline">プライバシーポリシー</Link>に同意したものとみなします。
      </p>
      <Link href="/login" className="mt-2 text-center text-[13px] text-sub">
        アカウントがある方は <b className="text-ink">ログイン</b>
      </Link>
    </div>
  );
}
