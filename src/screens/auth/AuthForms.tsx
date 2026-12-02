"use client";

import Link from "next/link";
import { useState } from "react";
import type { ActionState } from "@/domain/action";
import { requestResetAction, signInAction, signUpAction, signUpWithIdAction, updatePasswordAction } from "@/server/services/auth";
import { Button, Field, Note, Notice, TextLink, useAction } from "@/ui";

// サーバーの操作は (前の状態, FormData) を受け取るので、FormData だけ受け取る形にそろえる
const wrap = (fn: (prev: ActionState, fd: FormData) => Promise<ActionState>) => (fd: FormData) => fn(null, fd);
const signIn = wrap(signInAction);
const signUpId = wrap(signUpWithIdAction);
const signUpMail = wrap(signUpAction);
const reset = wrap(requestResetAction);
const update = wrap(updatePasswordAction);

function Result({ r }: { r: ActionState }) {
  return r ? <Notice kind={r.ok ? "ok" : "error"} className="mt-4">{r.message}</Notice> : null;
}

const Foot = ({ children }: { children: React.ReactNode }) => <div className="mt-5 flex flex-col items-center gap-3 text-[13px] text-ink-2">{children}</div>;

/** ログイン（画面案 A01・A01e）：ID とパスワード。メールで登録した人はメールアドレスでも入れる */
export function LoginForm() {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const act = useAction(signIn);
  return (
    <form onSubmit={(e) => (e.preventDefault(), void act.run({ id, password: pw }))}>
      <Field label="ID" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      <Field label="パスワード" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
      <Result r={act.result} />
      <Button type="submit" size="lg" className="mt-[22px]" disabled={act.pending}>
        {act.pending ? "ログインしています…" : "ログイン"}
      </Button>
      <Foot>
        <Link href="/reset">パスワードを忘れたら</Link>
        <Link href="/signup">
          はじめての方は <b className="text-ink">新規登録</b>
        </Link>
      </Foot>
    </form>
  );
}

/** 新規登録（画面案 A03・A03d・A03e）：ニックネーム・ID・パスワードだけ。メールは景品交換のときに */
export function SignupForm() {
  const [byMail, setByMail] = useState(false);
  const [f, setF] = useState({ nickname: "", id: "", email: "", password: "" });
  const act = useAction(byMail ? signUpMail : signUpId);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={(e) => (e.preventDefault(), void act.run(f))}>
      {byMail ? (
        <Field label="メールアドレス" type="email" value={f.email} onChange={set("email")} autoComplete="email" required />
      ) : (
        <>
          <Field label="ニックネーム" value={f.nickname} onChange={set("nickname")} maxLength={30} autoComplete="nickname" required />
          <Field label="ID" hint="英数字と _ で3〜20文字・あとから変えられません" value={f.id} onChange={set("id")} pattern="@?[A-Za-z0-9_]{3,20}" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
        </>
      )}
      <Field label="パスワード" hint="8文字以上" type="password" value={f.password} onChange={set("password")} minLength={8} autoComplete="new-password" required />
      <Result r={act.result} />
      <Button type="submit" size="lg" className="mt-[22px]" disabled={act.pending}>
        {byMail ? "登録する" : "はじめる"}
      </Button>
      {!byMail && <Note className="text-center">メールアドレスは、遊び場で景品と交換するときに登録します。</Note>}
      <Foot>
        <button type="button" className="text-xs text-ink-3 underline underline-offset-4" onClick={() => setByMail((v) => !v)}>
          {byMail ? "IDで登録する" : "メールアドレスで登録する"}
        </button>
        <span className="text-center text-[11px] text-ink-3">
          登録すると、<TextLink href="/terms">利用規約</TextLink>と<TextLink href="/privacy">プライバシーポリシー</TextLink>に同意したものとみなします。
        </span>
        <Link href="/login">
          アカウントがある方は <b className="text-ink">ログイン</b>
        </Link>
      </Foot>
    </form>
  );
}

/** パスワードの再設定（画面案 A05・A05s） */
export function ResetForm() {
  const [email, setEmail] = useState("");
  const act = useAction(reset);
  return (
    <form onSubmit={(e) => (e.preventDefault(), void act.run({ email }))}>
      <h2 className="font-figure text-xl font-semibold">パスワードの再設定</h2>
      <Note>メールを登録していないアカウントは、再設定できません。</Note>
      <Field label="メールアドレス" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      <Result r={act.result} />
      <Button type="submit" size="lg" className="mt-[22px]" disabled={act.pending}>
        再設定メールを送る
      </Button>
      <Foot>
        <Link href="/login">ログインへ戻る</Link>
      </Foot>
    </form>
  );
}

/** 新しいパスワード（画面案 A06） */
export function UpdatePasswordForm() {
  const [pw, setPw] = useState("");
  const act = useAction(update);
  return (
    <form onSubmit={(e) => (e.preventDefault(), void act.run({ password: pw }))}>
      <h2 className="font-figure text-xl font-semibold">新しいパスワード</h2>
      <Field label="新しいパスワード" hint="8文字以上" type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} autoComplete="new-password" required />
      <Result r={act.result} />
      <Button type="submit" size="lg" className="mt-[22px]" disabled={act.pending}>
        変更する
      </Button>
    </form>
  );
}
