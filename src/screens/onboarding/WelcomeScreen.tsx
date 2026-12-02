"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createProfile, signOut } from "@/client/mutations";
import { useMe } from "@/client/queries";
import { Button, Field, Loading, Notice, useAction } from "@/ui";

/** はじめまして（画面案 A02）：メールで登録した人だけが通る。ID とニックネームを決める */
export function WelcomeScreen() {
  const router = useRouter();
  const me = useMe();
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const act = useAction(createProfile);
  useEffect(() => {
    if (!me.data || !me.fresh) return;
    if (!me.data.userId) router.replace("/login");
    else if (me.data.profile) router.replace("/me");
  }, [me.data, me.fresh, router]);
  if (!me.fresh || !me.data?.userId || me.data.profile) return <Loading error={me.error} />;
  return (
    <main className="mx-auto max-w-[430px] px-6 pt-16">
      <h1 className="font-figure text-[26px] font-semibold tracking-[0.06em]">はじめまして</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-2">名刺に出る名前と、IDを決めてください。IDはあとから変えられません。</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await act.run({ handle, display_name: name });
          if (r?.ok) router.replace("/starter");
        }}
      >
        <Field label="ニックネーム" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} required />
        <Field label="ID" hint="英数字と _ で3〜20文字" value={handle} onChange={(e) => setHandle(e.target.value)} pattern="[A-Za-z0-9_]{3,20}" autoCapitalize="none" required />
        {act.result && !act.result.ok && <Notice kind="error" className="mt-4">{act.result.message}</Notice>}
        <Button type="submit" size="lg" className="mt-[22px]" disabled={act.pending}>
          はじめる
        </Button>
      </form>
      <button
        type="button"
        className="mx-auto mt-6 block text-xs text-ink-3 underline underline-offset-4"
        onClick={async () => {
          await signOut();
          router.replace("/login");
        }}
      >
        ログアウト
      </button>
    </main>
  );
}
