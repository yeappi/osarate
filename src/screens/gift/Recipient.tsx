"use client";

import { useEffect, useId, useState } from "react";
import { useFollowing, useMe } from "@/client/queries";
import { sb } from "@/client/supabase";
import { Avatar, Field } from "@/ui";

/** 贈る相手。@ID を入れると表示名を確かめる（送り間違いを防ぐ）。URL の ?to=@handle を最初に入れる */
export function useRecipient() {
  const me = useMe();
  const following = useFollowing(me.data?.userId ?? null);
  const [to, setTo] = useState("");
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("to");
    if (q) setTo(q.startsWith("@") ? q : `@${q}`);
  }, []);
  const handle = to.replace(/^@/, "").trim();
  useEffect(() => {
    setName(null);
    if (!/^[A-Za-z0-9_]{3,20}$/.test(handle)) return;
    const f = following.data?.find((p) => p.handle.toLowerCase() === handle.toLowerCase());
    if (f) return setName(f.display_name);
    const t = setTimeout(async () => {
      const { data } = await sb().from("oshi_profiles").select("display_name").ilike("handle", handle).maybeSingle();
      setName((data?.display_name as string | undefined) ?? "");
    }, 400);
    return () => clearTimeout(t);
  }, [handle, following.data]);
  return { to, setTo, handle, name, ok: !!name, following: following.data ?? [] };
}

/** 贈る相手の欄（画面案 .flabel + .who）。フォロー中の人は候補に出る */
export function RecipientField({ r }: { r: ReturnType<typeof useRecipient> }) {
  const listId = useId();
  return (
    <div>
      <Field label="贈る相手" placeholder="@ユーザーID" value={r.to} onChange={(e) => r.setTo(e.target.value)} list={listId} autoComplete="off" autoCapitalize="none" />
      <datalist id={listId}>
        {r.following.map((p) => (
          <option key={p.user_id} value={`@${p.handle}`}>
            {p.display_name}
          </option>
        ))}
      </datalist>
      {r.name !== null &&
        (r.name ? (
          <div className="mt-2 flex w-fit items-center gap-2.5 rounded-full bg-surface py-2 pl-2 pr-3 shadow-[inset_0_0_0_1px_var(--t-hair)]">
            <Avatar name={r.name} size={30} />
            <span className="text-sm font-semibold">
              {r.name}
              <small className="ml-0.5 text-xs font-normal text-ink-3">@{r.handle}</small>
            </span>
          </div>
        ) : (
          <p className="mt-1.5 text-xs text-err">このユーザーは見つかりません</p>
        ))}
    </div>
  );
}

/** URL の ?to=（お礼を返すときの宛先） */
export function useToParam() {
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    setTo(new URLSearchParams(window.location.search).get("to"));
  }, []);
  return to;
}
