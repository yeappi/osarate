"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { chooseStarter } from "@/client/mutations";
import { useMe, useStarterOptions } from "@/client/queries";
import { ActionBar, BookCover, Loading, Notice, SectionHead, Tile, TileGrid, bookColor, cx, useAction } from "@/ui";

/** はじまりのアイテム（画面案 H01 の前）：シールとシール帳を1つずつ選ぶ。ここで選べるものはプレゼントでしか手に入らない */
export function StarterScreen() {
  const router = useRouter();
  const me = useMe();
  const opts = useStarterOptions(!!me.data?.profile);
  const [sticker, setSticker] = useState<number | null>(null);
  const [book, setBook] = useState<number | null>(null);
  const act = useAction(chooseStarter);
  useEffect(() => {
    if (!me.data || !me.fresh) return;
    if (!me.data.userId) router.replace("/login");
    else if (!me.data.profile) router.replace("/welcome");
    else if (opts.data?.chosen && opts.fresh) router.replace("/me");
  }, [me.data, me.fresh, opts.data, opts.fresh, router]);
  if (!opts.data || opts.data.chosen) return <Loading error={me.error ?? opts.error} />;

  return (
    <main className="mx-auto max-w-[430px] px-5 pb-40 pt-10">
      <h1 className="font-figure text-[26px] font-semibold tracking-[0.06em]">はじまりのアイテム</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-2">シールとシール帳を1つずつ選んでください。ここで選べるものはSHOPや図鑑では買えず、持っている人からのプレゼントでしか手に入りません。</p>
      <SectionHead title="シール" className="mt-7" />
      <TileGrid>
        {opts.data.stickers.map((s) => (
          <Tile key={s.id} name={s.name} image={s.image_path} selected={sticker === s.id} onClick={() => setSticker(s.id)} />
        ))}
      </TileGrid>
      <SectionHead title="シール帳" className="mt-7" />
      <div className="grid grid-cols-3 gap-3">
        {opts.data.books.map((b, i) => (
          <button key={b.id} type="button" aria-pressed={book === b.id} onClick={() => setBook(b.id)} className="flex flex-col gap-2 text-left">
            <BookCover color={bookColor(b.theme, i)} className={cx(book === b.id && "shadow-[0_0_0_2px_var(--t-paper),0_0_0_3.5px_var(--t-ink)]")} />
            <b className="text-xs font-semibold">{b.name}</b>
            <span className="-mt-1.5 text-[11px] text-ink-3">{b.page_count}ページ</span>
          </button>
        ))}
      </div>
      {act.result && !act.result.ok && <Notice kind="error" className="mt-4">{act.result.message}</Notice>}
      <ActionBar note={!sticker || !book ? "シールとシール帳を選んでください" : undefined}>
        <button
          type="button"
          disabled={!sticker || !book || act.pending}
          onClick={async () => {
            const r = await act.run({ stickerType: sticker, bookType: book });
            if (r?.ok) router.replace("/me");
          }}
          className="flex h-[52px] w-full items-center justify-center rounded-l bg-primary text-[15px] font-semibold tracking-[0.06em] text-on-primary shadow-primary disabled:opacity-40 disabled:shadow-none"
        >
          これにする
        </button>
      </ActionBar>
    </main>
  );
}
