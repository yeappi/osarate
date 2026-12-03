"use client";

import Link from "next/link";
import { useState } from "react";
import { useListings } from "@/client/queries";
import { formatNum } from "@/domain/format";
import type { Listing } from "@/domain/types";
import { Screen } from "@/shell/Screen";
import { BookCover, Empty, Loading, SectionHead, StickerArt, Tile, TileGrid, UnderlineTabs, bookColor } from "@/ui";
import { limitLabel, listingName, soldOut, stockLeft } from "./listing";

/** SHOP（画面案 S01・S01b・S01e）：限定のシールとシール帳。押すと品物の画面（S02） */
export function ShopScreen() {
  const q = useListings("shop");
  const [tab, setTab] = useState<"sticker" | "book">("sticker");
  const list = (q.data ?? []).filter((l) => (tab === "sticker" ? !!l.sticker_type : !!l.book_type));
  const [feature, ...rest] = list;

  return (
    <Screen title="SHOP">
      <UnderlineTabs
        items={[
          { value: "sticker", label: "限定のシール" },
          { value: "book", label: "シール帳" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {!q.data ? (
        <Loading error={q.error} />
      ) : !feature ? (
        <Empty title="いま並んでいる限定品はありません" body="基本のシールは、図鑑からいつでも買えます。" actions={[{ label: "図鑑で買う", href: "/dex/main" }]} />
      ) : (
        <>
          <Feature l={feature} />
          {rest.length > 0 && (
            <>
              <SectionHead title="いま買える" aside={`${rest.length}点`} className="mb-3 mt-6" />
              <TileGrid>
                {rest.map((l) =>
                  l.sticker_type ? (
                    <Tile
                      key={l.id}
                      href={`/shop/item?id=${l.id}`}
                      name={listingName(l)}
                      image={l.sticker_type.image_path}
                      badge={soldOut(l) ? "売り切れ" : limitLabel(l)}
                      off={soldOut(l)}
                      sub={`${formatNum(l.price)}pt`}
                    />
                  ) : (
                    <Link key={l.id} href={`/shop/item?id=${l.id}`} className="flex flex-col gap-1.5">
                      <BookCover color={bookColor(l.book_type?.theme, l.id)} />
                      <b className="text-center text-[11px] font-semibold">{listingName(l)}</b>
                      <span className="-mt-[3px] text-center font-figure text-xs text-ink-2">{formatNum(l.price)}pt</span>
                    </Link>
                  ),
                )}
              </TileGrid>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

/** いちばん上の大きな1点（画面案 .feature） */
function Feature({ l }: { l: Listing }) {
  const left = stockLeft(l);
  const limit = limitLabel(l);
  return (
    <Link href={`/shop/item?id=${l.id}`} className="flex h-[190px] items-center gap-3.5 overflow-hidden rounded-l bg-surface px-5 shadow-hair active:scale-[0.99]">
      <div className="grid h-[150px] w-[130px] flex-none place-items-center">
        {l.sticker_type ? <StickerArt thumb name={listingName(l)} path={l.sticker_type.image_path} /> : <BookCover color={bookColor(l.book_type?.theme, l.id)} className="w-[96px]" />}
      </div>
      <div className="min-w-0">
        <span className="mb-1.5 block text-xs text-ink-3">限定{limit && !limit.startsWith("のこり") ? `・${limit}` : ""}</span>
        <b className="block font-figure text-xl font-semibold leading-snug">{listingName(l)}</b>
        {left != null && (
          <span className="mt-1 block text-xs text-ink-3">
            のこり {left} / {l.stock}
          </span>
        )}
        <div className="figure mt-3 text-xl">
          {formatNum(l.price)}
          <small className="ml-0.5 text-xs">pt</small>
        </div>
      </div>
    </Link>
  );
}
