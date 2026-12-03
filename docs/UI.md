# 画面の作り方（2026-12-02 作り直し）

見た目は**デザインボードの画面案（`projects/oshirate/screens/*.html`）を見本**にする。画面案の CSS・クラス名は持ち込まない。

## 置き場所

| 場所 | 中身 | 決まり |
|---|---|---|
| `src/app/**/page.tsx` | ルーティング | `screens` の画面を1つ返すだけ。中で見た目を書かない |
| `src/screens/<領域>/` | 画面 | データ取得（`client/queries`）と書き込み（`useAction` + `client/mutations`）を、`ui` の部品で組む |
| `src/shell/` | 画面の枠 | `Screen`（ヘッダー：題・戻る・残高・ログインボーナス、左右の余白）、`BottomNav` |
| `src/ui/` | 部品 | 見た目はここだけ。props で形を変える。`ui/index.ts` から読む |
| `src/app/globals.css` | 値 | 色・角丸・影・文字。Tailwind のテーマ（`bg-fill` `text-ink-2` `rounded-l` `shadow-hair` …）と `sticker` `figure` `gutter` `bleed` |

## やってはいけないこと

- 画面（screens）で色の値（`#xxxxxx`、`rgba()`）を直接書く。値が要るなら globals.css に足す
- 画面で同じ形を何度も書く。2回出たら `ui` に部品を足す
- `app/` の page.tsx に見た目やデータ取得を書く
- 書き込みを `client/mutations.ts` を通さずに呼ぶ

## 部品（src/ui）

| 部品 | 画面案 |
|---|---|
| `Screen`（shell） | `.tabbar` + `.scroll`。`title` `back` `balance="coin"` `bare`（名刺のように上を自分で描く） |
| `Button` `ButtonPair` `TextLink` | `.btn-big` `.btn-ink` `.btn-line` `.pill` `.two-btn`。`kind`（primary/secondary/ghost）× `size`（lg/md/sm/xs）。`href` でリンク、`decor` で押せる親の中の飾り |
| `UnderlineTabs` `Chips` `Segmented` `TextTabs` | `.seg` `.chips` `.seg2` 見出し右の小さな切り替え |
| `Section` `SectionHead` `Rule` `Note` | `.sec-h` 区切り線 `.fnote` |
| `Tile` `TileGrid` | `.grid3` `.cell`（購入可などの札・灰色・選択） |
| `Row` `Figure` | 一覧の行（`.rank` `.gift` `.mach` `.prize` `.quest` `.dex-row` の共通形） |
| `Avatar` | 名前から色が決まる丸いアイコン |
| `StickerArt` `Pack` `BookCover` `Spine` | シールの絵（影つき）・未開封のパック・シール帳の表紙・背表紙 |
| `Meter` `Percent` `Progress` | `.meter` `.pct` `.progress` |
| `Panel` `ActionBar` `BalanceLine` `TransferFlow` | `.panel` `.actbar` `.mine` `.flow` |
| `Sheet` `Confirm` `useToast` `Notice` `Empty` `Loading` | 下から出るシート・確認・短いお知らせ・画面の中のお知らせ・空のとき |
| `Field` `TextArea` `Check` | `.flabel` + `.inp` |
| `useAction` `Form` | 書き込みの呼び出し（冪等キーつき）。`Form` は運営画面用 |

## 画面案と見比べる

`node scripts/preview/render.mjs [画面ID...]` で `/tmp/preview/<ID>.png`（左：画面案、右：本物の画面に見本データを入れたもの）ができる。
見本データは `scripts/preview/data.ts`、画面の一覧は `scripts/preview/screens.tsx`。画面を作ったら一覧に足して見比べる。
デザインボードの場所は環境変数 `BOARD`（既定 `/home/claude/design-board/projects/oshirate`）。

## 共通の画面部品（screens 内）

- `screens/book/StickerEditor` — シールを貼る編集画面。名刺（`me/BoardEditScreen`）とシール帳（`book/BookScreen`）が共用する。`?add=<シールID>` で選んだ状態から始まる
- `screens/stickers/OpenFlow` — 開封の流れ（O01〜O05）。バッグから呼ぶ
- `screens/admin/kit` — 運営の画面の枠と入力欄（M01〜M07）
- 一覧の小さな絵は `StickerArt thumb`（`public/stickers/t/*.webp`。作り直しは `scripts/make-thumbs.py`）
