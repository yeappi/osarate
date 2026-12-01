// 浮かぶメモ（操作しながら改善点を残す）の保存形式と書き出し。DOM・React に依存しない
// 保存はこの端末のブラウザだけ（localStorage）。サーバーには送らない

export const MEMO_KEY = "osarate_memo_v1";
export const MEMO_ON_KEY = "osarate_memo_on";

export type MemoNote = {
  id: string;
  path: string; // その画面のURL（? 以降も含む。memo= は除く）
  x: number; // ページ上の位置（px）。スクロールしても同じ所に付く
  y: number;
  vw: number; // 書いたときの画面の幅・高さ
  vh: number;
  selector: string; // 押した所の部品
  text: string; // 押した所に出ていた文字
  body: string;
  status: "open" | "done";
  createdAt: string;
  updatedAt: string;
};

export type MemoStore = { version: 1; notes: MemoNote[] };

export const emptyStore = (): MemoStore => ({ version: 1, notes: [] });

export function parseStore(raw: string | null): MemoStore {
  if (!raw) return emptyStore();
  try {
    const v = JSON.parse(raw);
    if (v?.version !== 1 || !Array.isArray(v.notes)) return emptyStore();
    return { version: 1, notes: v.notes.filter((n: MemoNote) => n && typeof n.id === "string" && typeof n.body === "string") };
  } catch {
    return emptyStore();
  }
}

// ?memo=1 / ?memo=0 を外したURL（同じ画面のメモをまとめるため）
export function cleanPath(pathname: string, search: string): string {
  const q = new URLSearchParams(search);
  q.delete("memo");
  const s = q.toString();
  return pathname + (s ? "?" + s : "");
}

const line = (v: string) => v.replace(/[\r\n]+/g, " ").trim();

// AI に渡す文章。画面（URL）ごとにまとめる
export function exportMemos(notes: MemoNote[], appUrl: string): string {
  const open = notes.filter((n) => n.status === "open");
  const groups = new Map<string, MemoNote[]>();
  for (const n of open) groups.set(n.path, [...(groups.get(n.path) ?? []), n]);
  const out = [
    "# 推されーと 改善メモ（実際に操作しながら記録）",
    "",
    "対象リポジトリ: yeappi/osarate",
    "以下は公開中のアプリを操作して、気になった地点にピンを打って書いた改善要望です。URL・位置・部品で場所を特定し、最新のコードを確認して修正してください。",
    "",
  ];
  let i = 0;
  for (const [path, items] of groups) {
    out.push("## " + path, "URL: " + appUrl + path, "");
    for (const n of items) {
      out.push(
        `### ${++i}. ${n.text ? line(n.text).slice(0, 40) : "（文字のない所）"}`,
        `位置: ${Math.round(n.x)}, ${Math.round(n.y)}（画面 ${n.vw} × ${n.vh}）`,
        n.selector ? "部品: " + n.selector : "",
        "記録日時: " + n.createdAt,
        "改善要望:",
        n.body.trim(),
        "",
      );
    }
  }
  if (!open.length) out.push("（未対応のメモはありません）");
  return out.filter((l, k, a) => !(l === "" && a[k - 1] === "")).join("\n");
}
