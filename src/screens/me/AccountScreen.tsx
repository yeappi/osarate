"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { linkEmail, signOut } from "@/client/mutations";
import { useMailStatus, useMe } from "@/client/queries";
import { Screen } from "@/shell/Screen";
import { Button, Confirm, Field, Loading, Note, Notice, Row, useAction } from "@/ui";

/** アカウント（画面案 E03・E03m・E03o）：ID、メールアドレス（未登録なら登録）、ログアウト */
export function AccountScreen() {
  const me = useMe();
  const mail = useMailStatus(!!me.data?.profile);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [logout, setLogout] = useState(false);
  const send = useAction(linkEmail);
  const p = me.data?.profile;
  if (!p) return <Loading error={me.error} />;

  return (
    <Screen title="アカウント" back="/me/profile" balance="none">
      <Row title="ID" sub={`@${p.handle}（変えられません）`} />
      <Row
        title="メールアドレス"
        sub={mail.data?.has_email ? "登録ずみ" : mail.data?.pending_email ? `${mail.data.pending_email}（確認待ち）` : "未登録"}
      />
      {mail.data && !mail.data.has_email && (
        <div className="mt-2">
          <Note>登録すると、パスワードを忘れても戻せます。遊び場の景品交換にも要ります。</Note>
          <Field label="メールアドレス" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          {send.result && <Notice kind={send.result.ok ? "ok" : "error"} className="mt-3">{send.result.message}</Notice>}
          <Button size="lg" className="mt-4" disabled={send.pending || !email} onClick={() => send.run({ email })}>
            確認メールを送る
          </Button>
        </div>
      )}
      <Button kind="secondary" className="mt-10 w-full text-err" onClick={() => setLogout(true)}>
        ログアウト
      </Button>
      <Confirm
        open={logout}
        title="ログアウトしますか？"
        body="もう一度使うには、ログインが要ります。"
        okLabel="ログアウト"
        danger
        onCancel={() => setLogout(false)}
        onOk={async () => {
          await signOut();
          router.replace("/login");
        }}
      />
    </Screen>
  );
}
