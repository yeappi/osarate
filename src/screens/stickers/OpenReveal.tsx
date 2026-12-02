"use client";

import Link from "next/link";
import type { Sticker } from "@/domain/types";
import { Icon, StickerArt } from "@/ui";
import { rarityName } from "../shop/listing";

/** 開いた（画面案 O02・O05）：暗い全画面に、出たシールを大きく。次のパックへ／保管へ */
export function OpenReveal({ sticker, index, total, onNext, onClose }: { sticker: Sticker; index: number; total: number; onNext?: () => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[radial-gradient(120%_80%_at_50%_35%,#2b2722_0%,#141210_70%)] text-[#f3ede2]" role="dialog" aria-modal="true" aria-label="開いたシール">
      <button type="button" onClick={onClose} aria-label="閉じる" className="absolute right-3 top-3 grid h-11 w-11 place-items-center opacity-80">
        <Icon name="close" />
      </button>
      <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col items-center px-5 pt-[72px] text-center">
        {total > 1 && (
          <span className="text-[13px] tracking-[0.1em] opacity-80">
            <b className="text-base">{index}</b> / {total}
          </span>
        )}
        <span className="mt-6 rounded-full px-3 py-0.5 text-[11px] tracking-[0.2em] text-[#e9c46a] shadow-[inset_0_0_0_1px_#e9c46a]">NEW</span>
        <b className="mt-3.5 font-figure text-[26px] font-semibold tracking-[0.04em]">{sticker.type.name}</b>
        <span className="mt-1 text-xs tracking-[0.3em] text-[#e9c46a]">{rarityName(sticker.type.rarity)}</span>
        <div className="grid flex-1 place-items-center py-6">
          <StickerArt name={sticker.type.name} path={sticker.type.image_path} className="max-h-[300px] w-[260px] drop-shadow-[0_20px_40px_rgba(0,0,0,.5)]" />
        </div>
        <p className="mb-6 text-[13px] opacity-80">
          No.{String(sticker.serial_no).padStart(4, "0")} ・ 魅力値 {sticker.type.charm}
        </p>
        <div className="mb-[max(30px,env(safe-area-inset-bottom))] grid w-full grid-cols-[auto_1fr] gap-2.5">
          <Link href="/stickers/storage" className="grid h-[46px] place-items-center rounded-full px-5 text-sm font-semibold shadow-[inset_0_0_0_1px_rgba(243,237,226,.5)]">
            保管へ
          </Link>
          {onNext ? (
            <button type="button" onClick={onNext} className="h-[46px] rounded-full bg-[#f3ede2] text-sm font-semibold text-[#1b1b1d]">
              次のパックを開ける
            </button>
          ) : (
            <button type="button" onClick={onClose} className="h-[46px] rounded-full bg-[#f3ede2] text-sm font-semibold text-[#1b1b1d]">
              とじる
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
