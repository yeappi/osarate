"use client";

import Link from "next/link";
import { bookTone } from "@/components/BookTile";
import { Loading } from "@/components/Loading";
import { DEXES } from "@/config/app";
import { useBooks, useMe, useStickers, useUnreadGifts } from "@/client/queries";
import { QuestPanel } from "@/features/quest/QuestPanel";
import { SectionHead, packColor } from "@/features/stickers/parts";

// シールタブ（画面案 N01）：バッグへの入口、はじめてのクエスト、シール帳
export default function StickersPage() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const sealed = useStickers(uid, "sealed");
  const unread = useUnreadGifts(uid);
  const books = useBooks(uid);
  const nSealed = sealed.data?.length ?? 0;
  const nGift = unread.data ?? 0;
  const total = nSealed + nGift;
  const first = sealed.data?.slice(0, 3) ?? [];

  return (
    <div>
      {total > 0 ? (
        <Link href="/bag" className="flex items-center gap-3 rounded-l bg-surface p-[18px] shadow-[0_0_0_1px_var(--t-line)] active:scale-[0.99]">
          <div className="relative h-[46px] w-[46px] flex-none">
            {[0, 1, 2].map((i) => (
              <i
                key={i}
                className="absolute h-10 w-[30px] rounded shadow-[0_0_0_1px_var(--t-line),0_4px_10px_rgba(43,39,34,0.1)]"
                style={{ left: i * 8, top: [4, 2, 5][i], transform: `rotate(${[-8, -1, 7][i]}deg)`, background: first[i] ? packColor(first[i].type_id) : "var(--t-fill)" }}
              />
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <b className="figure block whitespace-nowrap text-base">未開封とギフト {total}つ</b>
            <span className="text-xs text-ink-3">
              未開封のパック {nSealed}・届いたギフト {nGift}
            </span>
          </div>
          <span className="btn-pill flex-none">バッグを見る</span>
        </Link>
      ) : (
        <div className="rounded-l bg-surface p-[18px] text-center shadow-[0_0_0_1px_var(--t-line)]">
          <b className="figure block text-base">いま開けるものは、ありません</b>
          <span className="mt-1.5 block text-xs text-ink-3">SHOPや遊び場で手に入ります</span>
          <Link href="/shop" className="btn-pill mt-3">
            SHOPで探す
          </Link>
        </div>
      )}

      <QuestPanel />

      <section className="mt-6">
        <SectionHead
          title="シール帳"
          right={
            <>
              <Link href="/stickers/storage">保管を見る</Link>
              <Link href={`/dex/${DEXES[0].slug}`}>図鑑を見る</Link>
            </>
          }
        />
        {!books.data ? (
          <Loading error={books.error} />
        ) : books.data.length === 0 ? (
          <p className="rounded-l bg-fill px-4 py-[18px] text-center text-[13px] leading-relaxed text-sub">シール帳はまだありません。SHOPのシール帳から選べます。</p>
        ) : (
          <ul className="grid grid-cols-3 gap-3">
            {books.data.map((b, i) => (
              <li key={b.id}>
                <Link href={`/stickers/books/${b.id}`} className="flex flex-col gap-2 active:scale-[0.98]">
                  <div
                    className={`relative aspect-[3/4] overflow-hidden rounded-[3px_6px_6px_3px] shadow-[inset_6px_0_0_rgba(0,0,0,0.07),0_6px_14px_rgba(43,39,34,0.12)] ${bookTone(b.type.theme, i)}`}
                  />
                  <b className="truncate text-xs font-semibold">{b.type.name}</b>
                  <span className="-mt-1.5 text-[11px] text-ink-3">
                    No.{b.serial_no}・{b.type.page_count}ページ
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
