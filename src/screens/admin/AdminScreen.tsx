"use client";

import {
  adminCreateBookType,
  adminCreateListing,
  adminCreateStickerType,
  adminGrant,
  adminResolveReport,
  adminSetListingActive,
  adminSetStickerTypeActive,
} from "@/client/mutations";
import { useState } from "react";
import { useAllTypes, useListings, useMe, useReports } from "@/client/queries";
import { formatNum } from "@/domain/format";
import { uploadStickerImage } from "@/server/services/admin";
import { Screen } from "@/shell/Screen";
import { Form, Loading, SectionHead, inputCls } from "@/ui";

const createStickerType = adminCreateStickerType(uploadStickerImage);

/** 運営（画面案 M01〜M07。最小限）。権限は DB 関数側でも確かめている */
export function AdminScreen() {
  const me = useMe();
  const types = useAllTypes();
  const shopQ = useListings("shop");
  const prizeQ = useListings("prize");
  const reports = useReports(!!me.data?.wallet?.is_admin);
  if (me.data?.wallet && !me.data.wallet.is_admin) return <Screen title="運営" back="/me" balance="none"><p className="text-sm">権限がありません</p></Screen>;
  if (!types.data || !shopQ.data || !prizeQ.data) return <Screen title="運営" back="/me" balance="none"><Loading error={types.error ?? shopQ.error ?? prizeQ.error} /></Screen>;
  const { stickerTypes, bookTypes } = types.data;
  const shop = shopQ.data;
  const prize = prizeQ.data;
  const col = "flex flex-col gap-1 text-sm";

  return (
    <Screen title="運営" back="/me" balance="none">
      
      <section>
        <SectionHead title={<>通報（未対応{reports.data && ` ${reports.data.length}件`}）</>} className="mt-6" />
        {!reports.data ? (
          <Loading error={reports.error} />
        ) : reports.data.length === 0 ? (
          <p className="text-sm text-ink-2">未対応の通報はありません</p>
        ) : (
          <ul className="space-y-2">
            {reports.data.map((r) => (
              <li key={r.id} className="space-y-1 rounded-l bg-surface p-4 text-sm shadow-hair">
                <div className="text-xs text-ink-2">
                  {new Date(r.created_at).toLocaleString("ja-JP")}・@{r.reporter_handle} → <a href={`/u/${r.target_handle}`} className="font-semibold underline underline-offset-2">@{r.target_handle}</a>
                </div>
                {r.reason && <p>理由：{r.reason}</p>}
                {r.message && <p className="rounded-m bg-fill px-2 py-1">ギフトのメッセージ：「{r.message}」</p>}
                <div className="flex gap-2">
                  {r.transfer_id && r.message && (
                    <Form action={adminResolveReport} submitLabel="メッセージを消して対応済み" confirm="ギフトのメッセージを消します">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="clear" value="1" />
                    </Form>
                  )}
                  <Form action={adminResolveReport} submitLabel="対応済みにする">
                    <input type="hidden" name="id" value={r.id} />
                  </Form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionHead title={<>シール種別を作成</>} className="mt-6" />
        <Form action={createStickerType} submitLabel="作成" className={col}>
          <select name="dex" className={inputCls}>
            <option value="main">メイン図鑑</option>
            <option value="elite">精鋭図鑑</option>
          </select>
          <input name="name" required placeholder="名前" className={inputCls} />
          <input name="image" type="file" accept="image/*" />
          <div className="flex gap-1">
            <input name="width" type="number" required min={1} max={360} placeholder="幅" className={`${inputCls} w-20`} />
            <input name="height" type="number" required min={1} max={480} placeholder="高さ" className={`${inputCls} w-20`} />
            <input name="charm" type="number" required min={0} placeholder="魅力値" className={`${inputCls} w-24`} />
          </div>
          <input name="priceOverride" type="number" min={0} placeholder="価格の個別指定（空欄なら魅力値×10）" className={inputCls} />
          <div className="flex gap-1">
            <select name="kind" className={inputCls}><option value="basic">基本</option><option value="special">特別</option></select>
            <select name="rarity" className={inputCls}>
              <option value="common">コモン</option><option value="rare">レア</option><option value="epic">エピック</option><option value="legend">レジェンド</option>
            </select>
            <select name="visibility" className={inputCls}><option value="always">常に図鑑に表示</option><option value="owned">所持するまで非表示</option></select>
          </div>
          <label><input type="checkbox" name="purchasable" defaultChecked /> 図鑑から購入可</label>
          <input name="maxSupply" type="number" min={1} placeholder="発行上限（任意）" className={inputCls} />
        </Form>
        <ul className="mt-2 space-y-1 text-xs">
          {stickerTypes.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <span className="flex-1">
                #{t.id} [{t.dex_id}] {t.name} 魅力値{t.charm} 発行{t.issued_count}
                {t.is_active ? "" : "（停止中）"}
              </span>
              <Form action={adminSetStickerTypeActive} submitLabel={t.is_active ? "停止" : "再開"}>
                <input type="hidden" name="typeId" value={t.id} />
                <input type="hidden" name="active" value={t.is_active ? "false" : "true"} />
              </Form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionHead title={<>シール帳種別を作成</>} className="mt-6" />
        <Form action={adminCreateBookType} submitLabel="作成" className={col}>
          <input name="name" required placeholder="名前" className={inputCls} />
          <div className="flex gap-1">
            <input name="pageCount" type="number" required min={1} max={50} placeholder="ページ数" className={`${inputCls} w-24`} />
            <input name="charm" type="number" min={0} placeholder="魅力値" className={`${inputCls} w-24`} />
            <input name="theme" placeholder="テーマ" className={`${inputCls} w-24`} />
          </div>
        </Form>
        <ul className="mt-2 text-xs">
          {bookTypes.map((b) => (
            <li key={b.id}>#{b.id} {b.name}（{b.page_count}P・魅力値{b.charm}）</li>
          ))}
        </ul>
      </section>

      <section>
        <SectionHead title={<>出品（SHOP / 景品）</>} className="mt-6" />
        <Form action={adminCreateListing} submitLabel="出品" className={col}>
          <div className="flex gap-1">
            <select name="venue" className={inputCls}><option value="shop">SHOP（pt）</option><option value="prize">景品（玉）</option></select>
            <select name="kind" className={inputCls}><option value="sticker">シール</option><option value="book">シール帳</option></select>
            <input name="typeId" type="number" required placeholder="種別ID" className={`${inputCls} w-24`} />
          </div>
          <div className="flex gap-1">
            <input name="price" type="number" required min={0} placeholder="価格" className={`${inputCls} w-24`} />
            <input name="stock" type="number" min={0} placeholder="在庫（任意）" className={`${inputCls} w-24`} />
            <input name="perUserLimit" type="number" min={1} placeholder="1人上限" className={`${inputCls} w-24`} />
          </div>
          <label>開始 <input name="startsAt" type="datetime-local" className={inputCls} /></label>
          <label>終了 <input name="endsAt" type="datetime-local" className={inputCls} /></label>
        </Form>
        <ul className="mt-2 space-y-1 text-xs">
          {[...shop, ...prize].map((l) => (
            <li key={l.id} className="flex items-center gap-2">
              <span className="flex-1">
                #{l.id} [{l.venue}] {l.sticker_type?.name ?? l.book_type?.name} {formatNum(l.price)} 販売{l.sold_count}
                {l.stock != null && `/${l.stock}`}
              </span>
              <Form action={adminSetListingActive} submitLabel="停止">
                <input type="hidden" name="listingId" value={l.id} />
                <input type="hidden" name="active" value="false" />
              </Form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionHead title={<>付与</>} className="mt-6" />
        <GrantForm myHandle={me.data?.profile?.handle ?? null} className={col} />
      </section>
    </Screen>
  );
}

type GrantKind = "points" | "sticker" | "book";

// 付与フォーム。種類に合わせて必要な欄だけ出す
function GrantForm({ myHandle, className }: { myHandle: string | null; className: string }) {
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<GrantKind>("points");
  return (
    <Form action={adminGrant} submitLabel="付与" className={className}>
      <div className="flex gap-1">
        <input name="to" required placeholder="@ユーザーID" className={`${inputCls} flex-1`} value={to} onChange={(e) => setTo(e.target.value)} />
        {myHandle && (
          <button type="button" className="inline-flex h-8 items-center rounded-full bg-fill px-3.5 text-[13px] font-semibold" onClick={() => setTo(`@${myHandle}`)}>
            自分に
          </button>
        )}
      </div>
      <select name="kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as GrantKind)}>
        <option value="points">ポイント</option><option value="sticker">シール</option><option value="book">シール帳</option>
      </select>
      {kind === "points" ? (
        <input name="points" type="number" min={1} required placeholder="付与するpt" className={inputCls} />
      ) : (
        <>
          <div className="flex gap-1">
            <input name="typeId" type="number" required placeholder="種別ID" className={`${inputCls} flex-1`} />
            <input name="qty" type="number" min={1} max={100} defaultValue={1} className={`${inputCls} w-20`} aria-label="個数" />
          </div>
          {kind === "sticker" && (
            <select name="state" className={inputCls}><option value="sealed">未開封で付与</option><option value="opened">開封済みで付与</option></select>
          )}
        </>
      )}
    </Form>
  );
}
