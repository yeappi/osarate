"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { StickerView } from "@/components/StickerView";
import { Confirm, Seg } from "@/components/ui";
import { linkEmail, setFavBooks, setFavorites, signOut, updateProfile } from "@/client/mutations";
import { useBooks, useMailStatus, useMe, useSetting, useShowcase, useStickers } from "@/client/queries";
import { AvatarPicker } from "@/features/profile/AvatarPicker";
import { BgEditor } from "@/features/profile/BgEditor";

// 名刺をととのえる（画面案 E01 ボード・E02 プロフィール設定・E03 アカウント）。上のタブで切り替える
type Tab = "board" | "top3" | "profile" | "account";

export default function EditProfilePage() {
  const router = useRouter();
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const opened = useStickers(uid, "opened"); // シール帳に貼っているものも選べる
  const books = useBooks(uid);
  const showcase = useShowcase(uid);
  const canvas = useSetting<{ w: number; h: number }>("profile_bg_canvas");
  const bgMax = useSetting<number>("profile_bg_max");
  const [tab, setTab] = useState<Tab>("board");
  const [top3, setTop3] = useState<Set<string> | null>(null);
  const [logout, setLogout] = useState(false);
  const mail = useMailStatus(!!me.data?.profile);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "board" || t === "top3" || t === "profile" || t === "account") setTab(t);
  }, []);

  const p = me.data?.profile;
  if (!p || !opened.data || !books.data || !showcase.data) {
    return <Loading error={me.error ?? opened.error ?? books.error ?? showcase.error} />;
  }
  const chosen = top3 ?? new Set(showcase.data.favorites.map((f) => f.sticker_id));
  const favBookIds = new Set(showcase.data.books.map((b) => b.id));
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else if (next.size < 3) next.add(id);
    setTop3(next);
  };

  return (
    <div>
      <Seg
        items={[
          { value: "board", label: "ボード" },
          { value: "top3", label: "厳選の3枚" },
          { value: "profile", label: "プロフィール" },
          { value: "account", label: "アカウント" },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "board" && (
        <section>
          <p className="mb-3 text-[13px] leading-relaxed text-sub">名刺の背景に、持っているシールを貼ります。名前と数字のまわりは空けておくと見やすくなります。</p>
          <BgEditor
            canvas={canvas.data ?? { w: 360, h: 480 }}
            max={bgMax.data ?? 20}
            initial={showcase.data.background}
            candidates={opened.data.map((s) => ({
              sticker_id: s.id,
              name: s.type.name,
              image_path: s.type.image_path,
              w: s.type.width,
              h: s.type.height,
            }))}
          />
        </section>
      )}

      {tab === "top3" && (
        <section>
          <ActionForm action={setFavorites} className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] text-sub">いちばん見せたいシールを3枚まで。</p>
              <span className="figure text-sm">{chosen.size} / 3</span>
            </div>
            {[...chosen].map((id) => (
              <input key={id} type="hidden" name="sticker" value={id} />
            ))}
            {opened.data.length === 0 ? (
              <p className="rounded-l bg-fill px-4 py-[18px] text-center text-[13px] text-sub">開けたシールがありません。パックを開けると選べます。</p>
            ) : (
              <ul className="grid grid-cols-4 gap-2.5">
                {opened.data.map((s) => {
                  const n = [...chosen].indexOf(s.id);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => toggle(s.id)}
                        aria-pressed={n >= 0}
                        className={`relative grid aspect-square w-full place-items-center rounded-m bg-tile ${n >= 0 ? "shadow-[0_0_0_2px_var(--t-bg),0_0_0_3.5px_var(--t-ink)]" : chosen.size >= 3 ? "opacity-40" : ""}`}
                      >
                        <StickerView name={s.type.name} imagePath={s.type.image_path} w={s.type.width} h={s.type.height} fixed={60} />
                        {n >= 0 && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-surface">{n + 1}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="submit" className="btn-big">
              この3枚にする
            </button>
          </ActionForm>

          <h2 className="figure mb-2 mt-8 text-lg">お気に入りのシール帳</h2>
          <ActionForm action={setFavBooks} className="flex flex-col gap-3">
            <ul>
              {books.data.map((b) => (
                <li key={b.id}>
                  <label className="flex items-center gap-3 border-b border-line py-3 text-sm">
                    <input type="checkbox" name="book" value={b.id} defaultChecked={favBookIds.has(b.id)} className="h-4 w-4" />
                    <span className="flex-1">{b.type.name}</span>
                    <span className="text-xs text-ink-3">No.{b.serial_no}</span>
                  </label>
                </li>
              ))}
            </ul>
            <button type="submit" className="btn-sub">
              3冊まで選んで保存
            </button>
          </ActionForm>
        </section>
      )}

      {tab === "profile" && (
        <section>
          <ActionForm action={updateProfile} className="flex flex-col gap-4">
            <div className="flex flex-col items-center">
              <AvatarPicker userId={p.user_id} initial={p.avatar_url} initialLetter={p.display_name.slice(0, 1)} />
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">ニックネーム</span>
              <input name="display_name" defaultValue={p.display_name} required maxLength={30} className="h-12 rounded-m bg-fill px-3.5 text-[15px] outline-none" />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">ID（変えられません）</span>
              <div className="flex h-12 items-center rounded-m bg-fill px-3.5 text-[15px] text-sub">@{p.handle}</div>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-3">ひとこと</span>
              <textarea name="bio" defaultValue={p.bio} maxLength={200} rows={3} className="rounded-m bg-fill px-3.5 py-3 text-[15px] leading-relaxed outline-none" />
            </label>
            <button type="submit" className="btn-big">
              保存
            </button>
          </ActionForm>
        </section>
      )}

      {tab === "account" && (
        <section>
          <div className="border-b border-line py-3.5">
            <span className="block text-xs text-ink-3">ID</span>
            <span className="text-[15px]">@{p.handle}</span>
          </div>
          <div className="border-b border-line py-3.5">
            <span className="block text-xs text-ink-3">メールアドレス</span>
            {mail.data?.has_email ? (
              <span className="text-[15px]">登録ずみ</span>
            ) : (
              <>
                <span className="text-[15px] text-ink-3">未登録</span>
                <p className="mt-1 text-[12px] leading-relaxed text-sub">登録すると、パスワードを忘れても戻せます。遊び場の景品交換のクエストにも要ります。</p>
                <ActionForm action={linkEmail} className="mt-3 flex flex-col gap-2.5">
                  <input name="email" type="email" required placeholder="you@example.com" className="h-12 rounded-m bg-fill px-3.5 text-[15px] outline-none" autoComplete="email" />
                  <button type="submit" className="btn-big">
                    確認メールを送る
                  </button>
                </ActionForm>
              </>
            )}
          </div>
          <button type="button" className="mt-8 h-12 w-full rounded-m bg-fill text-sm font-semibold text-accent-ink" onClick={() => setLogout(true)}>
            ログアウト
          </button>
        </section>
      )}

      <Confirm
        open={logout}
        title="ログアウトしますか？"
        body="もう一度使うには、ログインが要ります。"
        okLabel="ログアウト"
        danger
        onOk={async () => {
          await signOut();
          router.replace("/login");
        }}
        onCancel={() => setLogout(false)}
      />
    </div>
  );
}
