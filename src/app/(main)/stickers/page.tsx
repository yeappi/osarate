"use client";

import Link from "next/link";
import { Loading } from "@/components/Loading";
import { DEXES } from "@/config/app";
import { useBooks, useMe, useStickers, useUnreadGifts } from "@/client/queries";
import { QuestPanel } from "@/features/quest/QuestPanel";
import { bookColor } from "@/features/stickers/parts";

// シールタブ（画面案 N01・N01n）。マークアップとクラスは画面案のまま（見た目は oshi.css）
export default function StickersPage() {
  const me = useMe();
  const uid = me.data?.userId ?? null;
  const sealed = useStickers(uid, "sealed");
  const unread = useUnreadGifts(uid);
  const books = useBooks(uid);
  const nSealed = sealed.data?.length ?? 0;
  const nGift = unread.data ?? 0;
  const total = nSealed + nGift;

  return (
    <>
      {total > 0 ? (
        <Link className="lead v2" href="/bag">
          <div className="stack">
            {[0, 1, 2].map((i) => (
              <i key={i} style={{ left: i * 12, top: [4, 2, 5][i], transform: `rotate(${[-8, -1, 7][i]}deg)`, background: ["#d9c7a8", "#e8d5d5", "#c9d6cf"][i] }} />
            ))}
          </div>
          <div className="t">
            <b>未開封とギフト {total}つ</b>
            <span>
              未開封のパック {nSealed}・届いたギフト {nGift}
            </span>
          </div>
          <span className="btn-line nw">バッグを見る</span>
        </Link>
      ) : (
        <div className="lead v2">
          <div className="t">
            <b>いま開けるものは、ありません</b>
            <span>SHOPや遊び場で手に入ります</span>
          </div>
          <Link className="btn-line nw" href="/shop">
            SHOPで探す
          </Link>
        </div>
      )}

      <QuestPanel />

      <section style={{ marginTop: 26 }}>
        <div className="sec-h">
          <h2>シール帳</h2>
          <span>
            <Link href="/stickers/storage">保管を見る</Link>　<Link href={`/dex/${DEXES[0].slug}`}>図鑑を見る</Link>
          </span>
        </div>
        {!books.data ? (
          <Loading error={books.error} />
        ) : books.data.length === 0 ? (
          <p className="lead-p">シール帳はまだありません。SHOPのシール帳から選べます。</p>
        ) : (
          <div className="books">
            {books.data.map((b, i) => (
              <Link key={b.id} className="book" href={`/stickers/books/${b.id}`}>
                <div className="cover" style={{ background: bookColor(b.type.theme, i) }} />
                <b>{b.type.name}</b>
                <span>No.{b.serial_no}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
