"use client";

import { useMe } from "@/client/queries";
import { Screen } from "@/shell/Screen";
import { Button, Loading, Notice } from "@/ui";

/** 遊び場の各ゲームの枠：題・戻る・持ちコイン */
export function GameFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Screen title={title} back="/play" balance="coin">
      {children}
    </Screen>
  );
}

export const useCoins = () => useMe().data?.wallet?.balls ?? 0;

/** 台を用意しているあいだ。失敗したら理由と「もう一度」 */
export function Preparing({ failed, retry, error }: { failed?: string | null; retry: () => void; error?: string }) {
  if (error) return <Notice>準備中です。</Notice>;
  if (!failed) return <Loading />;
  return (
    <>
      <Notice kind="error">{failed}</Notice>
      <Button kind="secondary" onClick={retry}>
        もう一度
      </Button>
    </>
  );
}
