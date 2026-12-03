"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setFavBooks, setFavorites } from "@/client/mutations";
import { useBooks, useMe, useShowcase, useStickers } from "@/client/queries";
import { Screen } from "@/shell/Screen";
import { BookCover, Button, Loading, Note, SectionHead, StickerArt, bookColor, cx, useAction, useToast } from "@/ui";

/** 厳選の3枚とお気に入りのシール帳（画面案 P02 の「選びなおす」の先） */
export function Top3Screen() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const opened = useStickers(uid, "opened");
  const books = useBooks(uid);
  const showcase = useShowcase(uid);
  const [top3, setTop3] = useState<string[] | null>(null);
  const [fav, setFav] = useState<string[] | null>(null);
  const saveTop = useAction(setFavorites);
  const saveBooks = useAction(setFavBooks);
  const toast = useToast();
  const router = useRouter();

  if (!opened.data || !books.data || !showcase.data) return <Loading error={opened.error ?? books.error ?? showcase.error} />;
  const chosen = top3 ?? showcase.data.favorites.map((f) => f.sticker_id);
  const favBooks = fav ?? showcase.data.books.map((b) => b.id);
  const toggle = (list: string[], id: string, set: (v: string[]) => void) => set(list.includes(id) ? list.filter((x) => x !== id) : list.length < 3 ? [...list, id] : list);

  return (
    <Screen title="厳選の3枚" back="/me" balance="none">
      <SectionHead title="いちばん見せたいシール" aside={`${chosen.length} / 3`} />
      {opened.data.length === 0 ? (
        <Note>開けたシールがありません。パックを開けると選べます。</Note>
      ) : (
        <div className="grid grid-cols-4 gap-2.5">
          {opened.data.map((s) => {
            const n = chosen.indexOf(s.id);
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={n >= 0}
                onClick={() => toggle(chosen, s.id, setTop3)}
                className={cx("relative flex aspect-square items-center justify-center overflow-hidden rounded-m bg-tile p-2.5", n >= 0 && "shadow-[inset_0_0_0_2px_var(--t-ink)]", n < 0 && chosen.length >= 3 && "opacity-40")}
              >
                <StickerArt thumb name={s.type.name} path={s.type.image_path} />
                {n >= 0 && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-ink text-[11px] font-bold text-surface">{n + 1}</span>}
              </button>
            );
          })}
        </div>
      )}
      <Button
        size="lg"
        className="mt-5"
        disabled={saveTop.pending}
        onClick={async () => {
          const r = await saveTop.run({ sticker: chosen });
          toast(r?.message ?? "");
        }}
      >
        この{chosen.length}枚にする
      </Button>

      <SectionHead title="お気に入りのシール帳" aside={`${favBooks.length} / 3`} className="mt-9" />
      <div className="grid grid-cols-3 gap-3">
        {books.data.map((b, i) => {
          const on = favBooks.includes(b.id);
          return (
            <button key={b.id} type="button" aria-pressed={on} onClick={() => toggle(favBooks, b.id, setFav)} className={cx("flex flex-col gap-2 text-left", !on && favBooks.length >= 3 && "opacity-40")}>
              <BookCover color={bookColor(b.type.theme, i)} className={cx(on && "shadow-[0_0_0_2px_var(--t-paper),0_0_0_3.5px_var(--t-ink)]")} />
              <b className="truncate text-xs font-semibold">{b.type.name}</b>
            </button>
          );
        })}
      </div>
      <Button
        kind="secondary"
        className="mt-5 w-full"
        disabled={saveBooks.pending}
        onClick={async () => {
          const r = await saveBooks.run({ book: favBooks });
          toast(r?.message ?? "");
          if (r?.ok) router.push("/me");
        }}
      >
        シール帳を保存
      </Button>
    </Screen>
  );
}
