"use client";

import { useState } from "react";
import {
  adminCreateBookType,
  adminCreateListing,
  adminCreateStickerType,
  adminGrant,
  adminResolveReport,
  adminSetListingActive,
  adminSetStickerTypeActive,
  adminUpdateBookType,
  adminUpdateListing,
  adminUpdateStickerType,
} from "@/client/mutations";
import { useAdminListings, useAllTypes, useMe, useReports, useSetting, type AdminListing } from "@/client/queries";
import { formatNum, rarityLabel } from "@/domain/format";
import { uploadStickerImage } from "@/server/services/admin";
import { Form, Loading, Note, Row, Segmented, StickerArt } from "@/ui";
import { AField, AFrame, ASelect, AToggle, Pair, STACK, SaveButton } from "./kit";

const createStickerType = adminCreateStickerType(uploadStickerImage);

/** 一覧の行。「編集」で下にフォームを開く */
function EditRow({ lead, title, sub, trail, children }: { lead?: React.ReactNode; title: string; sub: string; trail?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-hair first:border-t-0">
      <Row
        dense
        className="border-t-0"
        lead={lead}
        title={title}
        sub={sub}
        trail={
          <span className="flex items-center gap-1.5">
            <button type="button" onClick={() => setOpen(!open)} className="h-8 rounded-full bg-fill px-3 text-[13px] font-semibold">
              {open ? "閉じる" : "編集"}
            </button>
            {trail}
          </span>
        }
      />
      {open && <div className="mb-4 rounded-l bg-fill/50 px-3 pb-3">{children}</div>}
    </div>
  );
}

/** datetime-local に入れる形（手元の時刻） */
const local = (v: string | null) => {
  if (!v) return "";
  const d = new Date(v);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const Thumb = ({ children }: { children: React.ReactNode }) => <span className="flex h-10 w-10 flex-none items-center justify-center rounded-m bg-tile p-1">{children}</span>;

/** 運営（画面案 M01）：メニュー */
export function AdminHome() {
  const me = useMe();
  const reports = useReports(!!me.data?.wallet?.is_admin);
  const n = reports.data?.length ?? 0;
  return (
    <AFrame title="運営" back="/me">
      <p className="mb-2 rounded-xl bg-fill px-3.5 py-2.5 text-[11px] text-ink-3">運営だけが見られる画面です。</p>
      <Row href="/admin/reports" title={n ? `通報（未対応 ${n}件）` : "通報"} sub="ユーザーからの通報" chevron />
      <Row href="/admin/stickers" title="シール種別" sub="登録・編集・公開停止" chevron />
      <Row href="/admin/books" title="シール帳種別" sub="登録・編集" chevron />
      <Row href="/admin/shop" title="SHOP出品" sub="出品・編集・停止と再開" chevron />
      <Row href="/admin/prizes" title="景品交換所" sub="品目とコインの値段" chevron />
      <Row href="/admin/grant" title="ユーザーへの付与" sub="シール・シール帳・ポイント" chevron />
      <Row href="/admin/settings" title="数値設定" sub="閲覧のみ（変更はSQL）" chevron />
    </AFrame>
  );
}

/** 通報 */
export function AdminReports() {
  const me = useMe();
  const reports = useReports(!!me.data?.wallet?.is_admin);
  return (
    <AFrame title="通報">
      {!reports.data ? (
        <Loading error={reports.error} />
      ) : reports.data.length === 0 ? (
        <p className="text-sm text-ink-2">未対応の通報はありません</p>
      ) : (
        reports.data.map((r) => (
          <div key={r.id} className="border-t border-hair py-3.5 text-sm first:border-t-0">
            <div className="text-xs text-ink-3">
              {new Date(r.created_at).toLocaleString("ja-JP")}・@{r.reporter_handle} →{" "}
              <a href={`/u/${r.target_handle}`} className="font-semibold text-ink">
                @{r.target_handle}
              </a>
            </div>
            {r.reason && <p className="mt-1">理由：{r.reason}</p>}
            {r.message && <p className="mt-1 rounded-m bg-fill px-2.5 py-1.5">ギフトのメッセージ：「{r.message}」</p>}
            <div className="mt-2 flex gap-2">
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
          </div>
        ))
      )}
    </AFrame>
  );
}

/** シール種別を登録（画面案 M02）。下に一覧（公開停止・再開） */
export function AdminStickers() {
  const types = useAllTypes();
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <AFrame title="シール種別を登録">
      <Form action={createStickerType} className={STACK}>
        <label className="flex h-[140px] cursor-pointer items-center justify-center overflow-hidden rounded-l border-[1.5px] border-dashed border-hair text-[13px] text-ink-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="max-h-full" /> : "画像を選ぶ"}
          <input name="image" type="file" accept="image/*" required className="hidden" onChange={(e) => e.target.files?.[0] && setPreview(URL.createObjectURL(e.target.files[0]))} />
        </label>
        <AField label="名前" name="name" required />
        <Pair>
          <AField label="幅" name="width" type="number" required min={1} max={360} />
          <AField label="高さ" name="height" type="number" required min={1} max={480} />
        </Pair>
        <Pair>
          <AField label="シール魅力値" name="charm" type="number" required min={0} />
          <AField label="基本売値（空なら 魅力値×10）" name="priceOverride" type="number" min={0} />
        </Pair>
        <Pair>
          <ASelect label="区分" name="kind" options={[["basic", "基本"], ["special", "特別"]]} />
          <ASelect label="希少度" name="rarity" options={[["common", "コモン"], ["rare", "レア"], ["epic", "エピック"], ["legend", "レジェンド"]]} />
        </Pair>
        <Pair>
          <ASelect label="図鑑" name="dex" options={[["main", "メイン図鑑"], ["elite", "精鋭図鑑"]]} />
          <AField label="発行上限（任意）" name="maxSupply" type="number" min={1} />
        </Pair>
        <div className="mt-3">
          <AToggle label="図鑑から買える" name="purchasable" defaultChecked />
          <label className="flex items-center justify-between border-b border-hair py-3.5 text-sm">
            図鑑での見え方
            <select name="visibility" className="h-9 rounded-m bg-fill px-2 text-sm">
              <option value="always">いつも出す</option>
              <option value="owned">持つまで出さない</option>
            </select>
          </label>
        </div>
        <SaveButton />
      </Form>
      {!types.data ? (
        <Loading error={types.error} />
      ) : (
        <div className="mt-8">
          {types.data.stickerTypes.map((t) => (
            <EditRow
              key={t.id}
              lead={
                <Thumb>
                  <StickerArt thumb name={t.name} path={t.image_path} />
                </Thumb>
              }
              title={`${t.name}${t.is_active ? "" : "（停止中）"}`}
              sub={`#${t.id}・${t.dex_id}・${rarityLabel(t.rarity)}・魅力値 ${t.charm}・発行 ${t.issued_count}${t.max_supply ? ` / ${t.max_supply}` : ""}`}
              trail={
                <Form action={adminSetStickerTypeActive} submitLabel={t.is_active ? "停止" : "再開"}>
                  <input type="hidden" name="typeId" value={t.id} />
                  <input type="hidden" name="active" value={t.is_active ? "false" : "true"} />
                </Form>
              }
            >
              <Form action={adminUpdateStickerType} className={STACK}>
                <input type="hidden" name="typeId" value={t.id} />
                <AField label="名前" name="name" required defaultValue={t.name} />
                <Pair>
                  <AField label="シール魅力値" name="charm" type="number" required min={0} defaultValue={t.charm} />
                  <AField label="基本売値（空なら 魅力値×10）" name="priceOverride" type="number" min={0} defaultValue={t.price_override ?? ""} />
                </Pair>
                <Pair>
                  <ASelect label="希少度" name="rarity" defaultValue={t.rarity} options={[["common", "コモン"], ["rare", "レア"], ["epic", "エピック"], ["legend", "レジェンド"]]} />
                  <AField label="発行上限（任意）" name="maxSupply" type="number" min={1} defaultValue={t.max_supply ?? ""} />
                </Pair>
                <Pair>
                  <ASelect label="図鑑での見え方" name="visibility" defaultValue={t.dex_visibility} options={[["always", "いつも出す"], ["owned", "持つまで出さない"]]} />
                  <AField label="並び順" name="sort" type="number" defaultValue={t.sort} />
                </Pair>
                <AToggle label="図鑑から買える" name="purchasable" defaultChecked={t.dex_purchasable} />
                <Note>画像・大きさ・図鑑・区分は、発行済みのシールに関わるので変えられません。</Note>
                <SaveButton />
              </Form>
            </EditRow>
          ))}
        </div>
      )}
    </AFrame>
  );
}

/** シール帳種別を登録（画面案 M03） */
export function AdminBooks() {
  const types = useAllTypes();
  return (
    <AFrame title="シール帳種別を登録">
      <Form action={adminCreateBookType} className={STACK}>
        <AField label="名前" name="name" required />
        <Pair>
          <AField label="ページ数" name="pageCount" type="number" required min={1} max={50} />
          <AField label="魅力値" name="charm" type="number" min={0} />
        </Pair>
        <AField label="帳面（テーマ）" name="theme" placeholder="kraft・midnight・rose など" />
        <Note>帳面はユーザーが変えられません。どこで表示しても、この帳面で描きます。</Note>
        <SaveButton />
      </Form>
      {types.data && (
        <div className="mt-8">
          {types.data.bookTypes.map((b) => (
            <EditRow key={b.id} title={b.name} sub={`#${b.id}・${b.page_count}ページ・魅力値 ${b.charm}・${b.theme}`}>
              <Form action={adminUpdateBookType} className={STACK}>
                <input type="hidden" name="typeId" value={b.id} />
                <AField label="名前" name="name" required defaultValue={b.name} />
                <Pair>
                  <AField label="魅力値" name="charm" type="number" min={0} defaultValue={b.charm} />
                  <AField label="基本売値（任意）" name="priceOverride" type="number" min={0} defaultValue={b.price_override ?? ""} />
                </Pair>
                <Note>ページ数と帳面は、貼ってあるシールに関わるので変えられません。</Note>
                <SaveButton />
              </Form>
            </EditRow>
          ))}
        </div>
      )}
    </AFrame>
  );
}

/** SHOP出品・景品交換所の品目（画面案 M04・M05） */
export function AdminListings({ venue }: { venue: "shop" | "prize" }) {
  const q = useAdminListings(venue);
  const unit = venue === "shop" ? "pt" : "コイン";
  return (
    <AFrame title={venue === "shop" ? "SHOP出品を登録" : "景品交換所の品目"}>
      <Form action={adminCreateListing} className={STACK}>
        <input type="hidden" name="venue" value={venue} />
        <Pair>
          <ASelect label="出すもの" name="kind" options={[["sticker", "シール"], ["book", "シール帳"]]} />
          <AField label="種別ID" name="typeId" type="number" required />
        </Pair>
        <Pair>
          <AField label={`値段（${unit}）`} name="price" type="number" required min={0} />
          <AField label="在庫（任意）" name="stock" type="number" min={0} />
        </Pair>
        <Pair>
          <AField label="販売開始" name="startsAt" type="datetime-local" />
          <AField label="販売終了" name="endsAt" type="datetime-local" />
        </Pair>
        <AField label="1人あたり購入上限（任意）" name="perUserLimit" type="number" min={1} />
        <Note>シール帳はギフトにできません（MVP）。</Note>
        <SaveButton label="出品する" />
      </Form>
      {!q.data ? (
        <Loading error={q.error} />
      ) : (
        <div className="mt-8">
          {q.data.map((l) => (
            <ListingRow key={l.id} l={l} unit={unit} />
          ))}
        </div>
      )}
    </AFrame>
  );
}

function ListingRow({ l, unit }: { l: AdminListing; unit: string }) {
  return (
    <EditRow
      lead={<Thumb>{l.sticker_type ? <StickerArt thumb name={l.sticker_type.name} path={l.sticker_type.image_path} /> : <span className="text-[9px] text-ink-3">帳</span>}</Thumb>}
      title={`${l.sticker_type?.name ?? l.book_type?.name ?? ""}${l.is_active ? "" : "（停止中）"}`}
      sub={`#${l.id}・${formatNum(l.price)}${unit}・販売 ${l.sold_count}${l.stock != null ? ` / ${l.stock}` : "・在庫制限なし"}${l.ends_at ? `・〜${new Date(l.ends_at).toLocaleDateString("ja-JP")}` : ""}`}
      trail={
        <Form action={adminSetListingActive} submitLabel={l.is_active ? "停止" : "再開"} confirm={l.is_active ? "この品目を下げます" : undefined}>
          <input type="hidden" name="listingId" value={l.id} />
          <input type="hidden" name="active" value={l.is_active ? "false" : "true"} />
        </Form>
      }
    >
      <Form action={adminUpdateListing} className={STACK}>
        <input type="hidden" name="listingId" value={l.id} />
        <Pair>
          <AField label={`値段（${unit}）`} name="price" type="number" required min={0} defaultValue={l.price} />
          <AField label="在庫（任意）" name="stock" type="number" min={0} defaultValue={l.stock ?? ""} />
        </Pair>
        <Pair>
          <AField label="販売開始" name="startsAt" type="datetime-local" defaultValue={local(l.starts_at)} />
          <AField label="販売終了" name="endsAt" type="datetime-local" defaultValue={local(l.ends_at)} />
        </Pair>
        <AField label="1人あたり購入上限（任意）" name="perUserLimit" type="number" min={1} defaultValue={l.per_user_limit ?? ""} />
        <SaveButton />
      </Form>
    </EditRow>
  );
}

/** ユーザーへの付与（画面案 M06） */
export function AdminGrant() {
  const me = useMe();
  const [kind, setKind] = useState<"sticker" | "book" | "points">("sticker");
  const [to, setTo] = useState("");
  const myHandle = me.data?.profile?.handle;
  return (
    <AFrame title="ユーザーへの付与">
      <Form action={adminGrant} className={STACK}>
        <div className="flex items-end gap-2">
          <AField label="相手" name="to" required placeholder="@ユーザーID" value={to} onChange={(e) => setTo(e.target.value)} className="flex-1" />
          {myHandle && (
            <button type="button" className="mb-1 h-10 rounded-full bg-fill px-3.5 text-[13px] font-semibold" onClick={() => setTo(`@${myHandle}`)}>
              自分に
            </button>
          )}
        </div>
        <span className="mb-1.5 mt-3.5 block text-[11px] text-ink-3">付与するもの</span>
        <input type="hidden" name="kind" value={kind} />
        <Segmented
          items={[
            { value: "sticker", label: "シール" },
            { value: "book", label: "シール帳" },
            { value: "points", label: "ポイント" },
          ]}
          value={kind}
          onChange={setKind}
        />
        {kind === "points" ? (
          <AField label="ポイント" name="points" type="number" required min={1} />
        ) : (
          <>
            <Pair>
              <AField label="種別ID" name="typeId" type="number" required />
              <AField label="枚数" name="qty" type="number" min={1} max={100} defaultValue={1} />
            </Pair>
            {kind === "sticker" && <ASelect label="状態" name="state" options={[["sealed", "未開封"], ["opened", "開封済み"]]} />}
          </>
        )}
        <SaveButton label="付与する" />
        <Note className="text-center">付与は台帳に記録されます。</Note>
      </Form>
    </AFrame>
  );
}

const SETTINGS: [string, string][] = [
  ["login_bonus", "ログインボーナス"],
  ["gift_reward", "ギフト還元"],
  ["profile_bg_max", "名刺に飾れる枚数"],
  ["play_setting_weights", "遊び場の設定配分"],
  ["play_rtp", "遊び場の機械割（設定1〜6）"],
  ["play_caps", "遊び場の上限"],
  ["play_scratch_price", "スクラッチ"],
  ["play_cats_bets", "猫競馬の賭け金"],
  ["pond_bait_price", "釣り堀の餌"],
];

/** 数値設定（画面案 M07）：閲覧のみ。変えるときは SQL */
export function AdminSettings() {
  return (
    <AFrame title="数値設定">
      <p className="mb-2 rounded-xl bg-fill px-3.5 py-2.5 text-[11px] text-ink-3">閲覧のみ。変更は SQL で行います（MVP）。</p>
      {SETTINGS.map(([k, l]) => (
        <SettingRow key={k} k={k} label={l} />
      ))}
    </AFrame>
  );
}

const show = (x: unknown): string =>
  Array.isArray(x) ? x.map(show).join(" / ") : x && typeof x === "object" ? Object.entries(x).map(([a, b]) => `${a} ${show(b)}`).join("・") : x == null ? "未設定" : String(x);

function SettingRow({ k, label }: { k: string; label: string }) {
  const v = useSetting<unknown>(k);
  return (
    <div className="border-b border-hair py-3">
      <span className="block text-[11px] text-ink-3">
        {label}（{k}）
      </span>
      <span className="text-sm">{v.data === undefined ? "…" : show(v.data)}</span>
    </div>
  );
}
