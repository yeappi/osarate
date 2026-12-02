"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Loading } from "@/components/Loading";
import { ShareButton } from "@/components/ShareButton";
import { Empty, Sheet } from "@/components/ui";
import { presentBook, toggleBookLike } from "@/client/mutations";
import { RecipientFields } from "@/features/gift/RecipientFields";
import { useBook, useBookLikes, useMe, useStorage } from "@/client/queries";
import { BookEditor } from "@/features/book-editor/BookEditor";

// シール帳の地の色（種類の theme ごと）
const PAGE_COLOR: Record<string, string> = { kraft: "#e6d5b8", midnight: "#2b2f4a", rose: "#f2d0d4" };

// シール帳（画面案 B01・B02）
export default function BookPage() {
  const { id } = useParams<{ id: string }>();
  const book = useBook(id);
  const me = useMe();
  const editable = !!book.data && me.data?.userId === book.data.book.owner_id;
  const storage = useStorage(editable ? me.data!.userId : null);
  const likes = useBookLikes(id, me.data?.userId ?? null);
  const [present, setPresent] = useState(false);

  if (book.data === undefined) return <Loading error={book.error} />;
  if (book.data === null) return <Empty title="シール帳が見つかりません" body="プレゼントされたか、なくなった可能性があります。" />;
  const { book: b, items } = book.data;

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <b className="figure mr-auto truncate text-lg">
          {b.type.name}
          <span className="ml-1.5 font-sans text-xs font-normal text-ink-3">No.{b.serial_no}</span>
        </b>
        <button
          type="button"
          className={`btn-pill ${likes.data?.liked ? "text-accent-ink" : "text-sub"}`}
          disabled={editable || !me.data?.userId}
          onClick={() => void toggleBookLike(b.id)}
          aria-label="いいね"
        >
          {likes.data?.liked ? "♥" : "♡"} {likes.data?.count ?? 0}
        </button>
        <ShareButton path={`/stickers/books/${b.id}`} title={`${b.type.name}｜推されーと`} className="btn-pill" />
        {editable && (
          <button type="button" className="btn-pill" onClick={() => setPresent(true)} aria-label="その他">
            …
          </button>
        )}
      </div>
      <BookEditor
        bookId={b.id}
        bookName={b.type.name}
        pageCount={b.type.page_count}
        canvas={{ w: b.type.page_w, h: b.type.page_h }}
        pageColor={PAGE_COLOR[b.type.theme]}
        items={items}
        editable={editable}
        storage={(storage.data ?? []).map((s) => ({
          sticker_id: s.id,
          name: s.type.name,
          image_path: s.type.image_path,
          w: s.type.width,
          h: s.type.height,
        }))}
      />
      <Sheet open={present} onClose={() => setPresent(false)} title="このシール帳をプレゼント">
        <ActionForm action={presentBook} className="flex flex-col gap-3" onDone={(r) => r?.ok && setTimeout(() => setPresent(false), 1200)}>
          <input type="hidden" name="bookId" value={b.id} />
          <p className="fnote">貼ってあるシールは先にはがしてください。プレゼントすると手元からなくなります。</p>
          <RecipientFields />
          <button type="submit" className="btn-big">
            プレゼントする
          </button>
        </ActionForm>
      </Sheet>
    </div>
  );
}
