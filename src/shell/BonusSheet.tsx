"use client";

import { claimLoginBonus } from "@/client/mutations";
import type { Wallet } from "@/domain/types";
import { Button, Note, Sheet, useAction, useToast } from "@/ui";

/** ログインボーナス（画面案 N04）。ヘッダーの贈り物のアイコンから開く */
export function BonusSheet({ open, onClose, wallet }: { open: boolean; onClose: () => void; wallet: Wallet }) {
  const claim = useAction(claimLoginBonus);
  const toast = useToast();
  return (
    <Sheet open={open} onClose={onClose} title="ログインボーナス">
      <p className="text-center text-[13px] text-ink-2">
        {wallet.login_streak > 0 ? `${wallet.login_streak}日つづけて来ています。` : ""}
        {wallet.login_bonus_available ? "今日の分を受け取れます。" : "今日の分は受け取りずみです。つぎは、あした0時から。"}
      </p>
      <div className="mt-5">
        {wallet.login_bonus_available ? (
          <Button
            size="lg"
            disabled={claim.pending}
            onClick={async () => {
              const r = await claim.run();
              toast(r?.message ?? "受け取りました");
              if (r?.ok) onClose();
            }}
          >
            受け取る
          </Button>
        ) : (
          <Button size="lg" kind="secondary" onClick={onClose}>
            とじる
          </Button>
        )}
      </div>
      <Note className="text-center">5日目からは毎日100pt。1日あけると1日目に戻ります。日付は日本時間0時で切り替わります。</Note>
    </Sheet>
  );
}
