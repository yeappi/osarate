"use client";

import Link from "next/link";
import { useBookCovers, useBooks, useMe, useStickers, useUnreadGifts } from "@/client/queries";
import { DEXES } from "@/config/app";
import { Screen } from "@/shell/Screen";
import { BookCover, Button, Loading, Section, bookColor } from "@/ui";
import { QuestList } from "./QuestList";

/** シールタブ（画面案 N01・N01n）：バッグへの入口、はじめてのクエスト、シール帳 */
export function StickersScreen() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const sealed = useStickers(uid, "sealed");
  const opened = useStickers(uid, "opened");
  const unread = useUnreadGifts(uid);
  const books = useBooks(uid);
  const covers = useBookCovers(uid);
  const nSealed = sealed.data?.length ?? 0;
  const nGift = unread.data ?? 0;

  return (
    <Screen title="シール">
      <BagLead sealed={nSealed} gifts={nGift} first={opened.data?.length === 0} />
      <QuestList />
      <Section
        title="シール帳"
        aside={
          <>
            <Link href="/stickers/storage">保管を見る</Link>
            <Link href={`/dex/${DEXES[0].slug}`}>図鑑を見る</Link>
          </>
        }
      >
        {!books.data ? (
          <Loading error={books.error} />
        ) : books.data.length === 0 ? (
          <p className="text-[13px] leading-[1.8] text-ink-2">シール帳はまだありません。SHOPのシール帳から選べます。</p>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {books.data.map((b, i) => (
              <Link key={b.id} href={`/stickers/books/${b.id}`} className="flex flex-col gap-2 active:scale-[0.98]">
                <BookCover color={bookColor(b.type.theme, i)} stickers={covers.data?.[b.id]?.stickers.map((s) => ({ ...s, w: Math.min(s.w * 1.2, 60) }))} />
                <b className="truncate text-xs font-semibold">{b.type.name}</b>
                <span className="-mt-1.5 text-[11px] text-ink-3">{covers.data?.[b.id] ? `${covers.data[b.id].placed}枚` : `No.${b.serial_no}`}</span>
              </Link>
            ))}
          </div>
        )}
      </Section>
    </Screen>
  );
}

/** 未開封とギフトの入口（画面案 .lead.v2） */
function BagLead({ sealed, gifts, first }: { sealed: number; gifts: number; first?: boolean }) {
  const total = sealed + gifts;
  const stack = (
    <span className="relative h-[46px] w-[46px] flex-none">
      {["#d9c7a8", "#e8d5d5", "#c9d6cf"].map((c, i) => (
        <i
          key={c}
          className="absolute h-10 w-[30px] rounded-[4px] shadow-[0_0_0_1px_var(--t-hair),0_4px_10px_rgba(43,39,34,.1)]"
          style={{ left: i * 12, top: [4, 2, 5][i], transform: `rotate(${[-8, -1, 7][i]}deg)`, background: c }}
        />
      ))}
    </span>
  );
  // はじめての日（画面案 H02）：まだ1枚も開けていない
  if (first && sealed > 0)
    return (
      <Link href="/bag" className="flex items-center gap-3 rounded-l bg-surface p-[18px] shadow-hair active:scale-[0.99]">
        {stack}
        <span className="min-w-0 flex-1">
          <b className="block font-figure text-base font-semibold">はじまりのパック</b>
          <span className="text-xs text-ink-3">開けると、最初のシールが出ます</span>
        </span>
        <Button size="sm" decor>
          開ける
        </Button>
      </Link>
    );
  const body =
    total > 0 ? (
      <>
        <span className="relative h-[46px] w-[46px] flex-none">
          {["#d9c7a8", "#e8d5d5", "#c9d6cf"].map((c, i) => (
            <i
              key={c}
              className="absolute h-10 w-[30px] rounded-[4px] shadow-[0_0_0_1px_var(--t-hair),0_4px_10px_rgba(43,39,34,.1)]"
              style={{ left: i * 12, top: [4, 2, 5][i], transform: `rotate(${[-8, -1, 7][i]}deg)`, background: c }}
            />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block whitespace-nowrap font-figure text-base font-semibold">未開封とギフト {total}つ</b>
          <span className="text-xs text-ink-3">
            未開封のパック {sealed}・届いたギフト {gifts}
          </span>
        </span>
        <Button kind="secondary" size="sm" decor>
          バッグを見る
        </Button>
      </>
    ) : (
      <>
        <span className="min-w-0 flex-1">
          <b className="block font-figure text-base font-semibold">いま開けるものは、ありません</b>
          <span className="text-xs text-ink-3">SHOPや遊び場で手に入ります</span>
        </span>
        <Button href="/shop" kind="secondary" size="sm">
          SHOPで探す
        </Button>
      </>
    );
  const cls = "flex items-center gap-3 rounded-l bg-surface p-[18px] shadow-hair";
  return total > 0 ? (
    <Link href="/bag" className={`${cls} active:scale-[0.99]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
