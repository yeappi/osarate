"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateProfile } from "@/client/mutations";
import { useMe } from "@/client/queries";
import { sb } from "@/client/supabase";
import { Screen } from "@/shell/Screen";
import { Avatar, Button, Field, Loading, Notice, Row, TextArea, useAction, useToast } from "@/ui";

/** 256px の正方形 WebP にする（アイコン） */
async function toSquareWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("変換に失敗しました"))), "image/webp", 0.85));
}

/** プロフィール設定（画面案 E02・E02e）：アイコン・ニックネーム・ひとこと。下にほかの設定への行 */
export function ProfileEditScreen() {
  const me = useMe();
  const p = me.data?.profile;
  if (!p) return <Loading error={me.error} />;
  return <Form key={p.user_id} p={p} />;
}

function Form({ p }: { p: NonNullable<NonNullable<ReturnType<typeof useMe>["data"]>["profile"]> }) {
  const router = useRouter();
  const toast = useToast();
  const save = useAction(updateProfile);
  const [name, setName] = useState(p.display_name);
  const [bio, setBio] = useState(p.bio);
  const [avatar, setAvatar] = useState(p.avatar_url ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const upload = async (f: File) => {
    setBusy(true);
    setErr(null);
    try {
      const path = `${p.user_id}/avatar.webp`;
      const up = await sb().storage.from("oshi-avatars").upload(path, await toSquareWebp(f), { contentType: "image/webp", upsert: true });
      if (up.error) throw new Error(up.error.message);
      setAvatar(`${sb().storage.from("oshi-avatars").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`);
    } catch (x) {
      setErr(x instanceof Error ? `アップロードできませんでした（${x.message}）` : "アップロードできませんでした");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="プロフィール設定" back="/me" balance="none">
      <div className="flex flex-col items-center pt-2">
        <Avatar name={name || p.display_name} url={avatar || null} size={92} ring="card" />
        <div className="mt-3 flex gap-2">
          <label className="inline-flex h-8 cursor-pointer items-center rounded-full bg-fill px-3.5 text-[13px] font-semibold">
            {busy ? "アップロード中…" : "画像を選ぶ"}
            <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => (e.target.files?.[0] && void upload(e.target.files[0]), (e.target.value = ""))} />
          </label>
          {avatar && (
            <Button kind="ghost" size="sm" onClick={() => setAvatar("")}>
              外す
            </Button>
          )}
        </div>
      </div>
      {err && <Notice kind="error" className="mt-3">{err}</Notice>}
      <Field label="ニックネーム" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      <Field label="ID（変えられません）" value={`@${p.handle}`} disabled readOnly />
      <TextArea label="ひとこと" value={bio} maxLength={200} rows={3} onChange={(e) => setBio(e.target.value)} />
      {save.result && !save.result.ok && <Notice kind="error" className="mt-3">{save.result.message}</Notice>}
      <Button
        size="lg"
        className="mt-6"
        disabled={save.pending || busy || !name.trim()}
        onClick={async () => {
          const r = await save.run({ display_name: name, bio, avatar_url: avatar });
          if (r?.ok) {
            toast("保存しました");
            router.push("/me");
          }
        }}
      >
        保存
      </Button>
      <div className="mt-8">
        <Row href="/me/edit" title="名刺のボード" sub="シールを飾る" chevron />
        <Row href="/me/top3" title="厳選の3枚・お気に入りのシール帳" chevron />
        <Row href="/me/account" title="アカウント" sub="メールアドレス・ログアウト" chevron />
      </div>
    </Screen>
  );
}
