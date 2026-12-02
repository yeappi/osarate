"use client";

import { useState } from "react";
import { block, report } from "@/client/mutations";
import { useIsBlocked, useMe } from "@/client/queries";
import type { PublicProfile } from "@/domain/types";
import { Button, Confirm, Field, Sheet, useAction, useToast } from "@/ui";
import { shareUrl } from "./share";

/** 他人の名刺の「…」（画面案 P03m）：シェア・ブロック・通報 */
export function ProfileMenu({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: PublicProfile }) {
  const me = useMe();
  const blocked = useIsBlocked(me.data?.userId ?? null, profile.user_id);
  const doBlock = useAction(block);
  const doReport = useAction(report);
  const toast = useToast();
  const [ask, setAsk] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <>
      <Sheet open={open && !ask} onClose={onClose} title={`${profile.display_name}さん`}>
        <div className="flex flex-col gap-2.5">
          <Button
            kind="secondary"
            onClick={async () => {
              if (await shareUrl(`/u/${profile.handle}`, `${profile.display_name}（@${profile.handle}）の名刺｜推されーと`)) toast("リンクをコピーしました");
            }}
          >
            名刺をシェアする
          </Button>
          {blocked.data ? (
            <Button
              kind="secondary"
              onClick={async () => {
                const r = await doBlock.run({ target: profile.user_id, mode: "unblock" });
                toast(r?.message ?? "ブロックを解除しました");
              }}
            >
              ブロックを解除する
            </Button>
          ) : (
            <Button kind="secondary" onClick={() => setAsk(true)}>
              ブロックする
            </Button>
          )}
          {reporting ? (
            <>
              <Field label="通報の理由（任意）" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button
                disabled={doReport.pending}
                onClick={async () => {
                  const r = await doReport.run({ target: profile.user_id, reason });
                  toast(r?.message ?? "通報しました");
                  if (r?.ok) onClose();
                }}
              >
                通報する
              </Button>
            </>
          ) : (
            <Button kind="ghost" onClick={() => setReporting(true)}>
              通報する
            </Button>
          )}
        </div>
      </Sheet>
      <Confirm
        open={ask}
        title={`${profile.display_name}さんをブロックしますか？`}
        body="この相手からギフト・プレゼントが届かなくなり、フォローも解除されます。"
        okLabel="ブロックする"
        danger
        busy={doBlock.pending}
        onCancel={() => setAsk(false)}
        onOk={async () => {
          const r = await doBlock.run({ target: profile.user_id, mode: "block" });
          setAsk(false);
          toast(r?.message ?? "ブロックしました");
          onClose();
        }}
      />
    </>
  );
}
