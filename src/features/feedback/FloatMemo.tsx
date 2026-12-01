"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MEMO_KEY, MEMO_ON_KEY, cleanPath, exportMemos, parseStore, type MemoNote, type MemoStore } from "./model";

/*
 * 浮かぶメモ：アプリを操作しながら、気になった地点にピンを打って改善点を書く
 * - URLに ?memo=1 を付けて開くとオン（この端末に覚える）。?memo=0 でオフ
 * - 右下の「📍」でピンを打つモード。押した所にメモを書ける。ピンはページに付いて、スクロールしても同じ所に出る
 * - 「✎」で一覧。対応済み・削除・その画面へ・まとめてコピー（AIに渡す文章）
 * - 保存はこの端末のブラウザだけ。サーバーとはつながない。アプリ本体の処理には触らない
 */
const CHIPS = ["文言", "色", "大きさ", "余白", "位置", "消す", "足す", "動き", "わかりにくい", "操作しにくい", "良い"];

function selectorOf(el: Element): string {
  const parts: string[] = [];
  for (let n: Element | null = el; n && n !== document.body && parts.length < 6; n = n.parentElement) {
    if (n.id) {
      parts.unshift("#" + CSS.escape(n.id));
      break;
    }
    let p = n.tagName.toLowerCase();
    const label = n.getAttribute("aria-label");
    if (label) p += `[aria-label="${label.slice(0, 30)}"]`;
    const peers = n.parentElement ? [...n.parentElement.children].filter((x) => x.tagName === n!.tagName) : [];
    if (peers.length > 1) p += `:nth-of-type(${peers.indexOf(n) + 1})`;
    parts.unshift(p);
  }
  return parts.join(" > ");
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

export function FloatMemo() {
  const pathname = usePathname();
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [store, setStore] = useState<MemoStore>({ version: 1, notes: [] });
  const [placing, setPlacing] = useState(false);
  const [draft, setDraft] = useState<{ note: MemoNote; isNew: boolean } | null>(null);
  const [chips, setChips] = useState<string[]>([]);
  const [listOpen, setListOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const layer = useRef<HTMLDivElement>(null);

  // オン・オフと保存データの読み込み
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    try {
      if (q.get("memo") === "1") localStorage.setItem(MEMO_ON_KEY, "1");
      if (q.get("memo") === "0") localStorage.removeItem(MEMO_ON_KEY);
      setOn(localStorage.getItem(MEMO_ON_KEY) === "1");
      setStore(parseStore(localStorage.getItem(MEMO_KEY)));
    } catch {
      setOn(false);
    }
    const sync = (e: StorageEvent) => e.key === MEMO_KEY && setStore(parseStore(e.newValue));
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => setSearch(location.search), [pathname]);

  const path = cleanPath(pathname, search);
  const save = useCallback((next: MemoStore) => {
    setStore(next);
    try {
      localStorage.setItem(MEMO_KEY, JSON.stringify(next));
    } catch {
      setMsg("保存できませんでした（ブラウザの容量）");
    }
  }, []);
  const here = useMemo(() => store.notes.filter((n) => n.path === path), [store, path]);
  const openCount = store.notes.filter((n) => n.status === "open").length;

  // ピンを打つ：押した所の部品と位置を記録して、入力を開く
  const place = (e: React.PointerEvent) => {
    const L = layer.current;
    if (!L) return;
    L.style.pointerEvents = "none";
    const el = document.elementFromPoint(e.clientX, e.clientY);
    L.style.pointerEvents = "";
    const target = el && !el.closest("[data-memo-ui]") ? el : null;
    const now = new Date().toISOString();
    setChips([]);
    setDraft({
      isNew: true,
      note: {
        id: uid(),
        path,
        x: e.clientX + window.scrollX,
        y: e.clientY + window.scrollY,
        vw: window.innerWidth,
        vh: window.innerHeight,
        selector: target ? selectorOf(target) : "",
        text: target ? ((target as HTMLElement).innerText || target.getAttribute("aria-label") || target.getAttribute("alt") || "").replace(/\s+/g, " ").trim().slice(0, 120) : "",
        body: "",
        status: "open",
        createdAt: now,
        updatedAt: now,
      },
    });
    setPlacing(false);
  };

  const commitDraft = () => {
    if (!draft) return;
    const body = (chips.length ? "【" + chips.join("・") + "】" : "") + draft.note.body.trim();
    if (!body) return;
    const n = { ...draft.note, body, updatedAt: new Date().toISOString() };
    save({ version: 1, notes: draft.isNew ? [...store.notes, n] : store.notes.map((x) => (x.id === n.id ? n : x)) });
    setDraft(null);
    setMsg(draft.isNew ? "メモしました" : "直しました");
  };
  const update = (id: string, f: (n: MemoNote) => MemoNote | null) =>
    save({ version: 1, notes: store.notes.flatMap((n) => (n.id === id ? (f(n) ? [f(n)!] : []) : [n])) });

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 1800);
    return () => clearTimeout(t);
  }, [msg]);

  const copy = async (share = false) => {
    const text = exportMemos(store.notes, location.origin);
    try {
      if (share && navigator.share) await navigator.share({ title: "推されーと 改善メモ", text });
      else {
        await navigator.clipboard.writeText(text);
        setMsg("コピーしました。AIに貼ってください");
      }
    } catch {
      setMsg("コピーできませんでした");
    }
  };

  if (!on) return null;
  return (
    <div data-memo-ui>
      {/* ページに付くピン（スクロールしても同じ所） */}
      <div className="pointer-events-none absolute left-0 top-0 z-[55]">
        {here.map((n, i) => (
          <button
            key={n.id}
            type="button"
            onClick={() => {
              setChips([]);
              setDraft({ note: n, isNew: false });
            }}
            className="pointer-events-auto absolute -ml-3.5 -mt-3.5 flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold text-white shadow-[0_0_0_2px_#fff,0_3px_8px_rgba(0,0,0,0.3)]"
            style={{ left: n.x, top: n.y, background: n.status === "done" ? "#8a948e" : "#e0573f" }}
            aria-label={`メモ${i + 1}：${n.body}`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* ピンを打つモード：画面の上に透明な面を重ねる（スクロールはできる） */}
      {placing && (
        <div
          ref={layer}
          className="fixed inset-0 z-[60] cursor-crosshair bg-[rgba(224,87,63,0.05)] [touch-action:pan-y]"
          onPointerUp={(e) => {
            if (e.pointerType !== "mouse" && e.isPrimary === false) return;
            place(e);
          }}
        >
          <span className="pointer-events-none fixed left-1/2 top-3 -translate-x-1/2 rounded-full bg-ink/85 px-3 py-1.5 text-xs text-white">
            メモしたい所を押してください
          </span>
        </div>
      )}

      {/* 右下に浮かぶボタン */}
      <div className="fixed bottom-[calc(96px+env(safe-area-inset-bottom))] right-3 z-[65] flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setPlacing((v) => !v)}
          aria-pressed={placing}
          className={`h-12 w-12 rounded-full text-lg shadow-lg ${placing ? "bg-[#e0573f] text-white" : "bg-white text-ink"}`}
          aria-label="ピンを打つ"
        >
          {placing ? "×" : "📍"}
        </button>
        <button type="button" onClick={() => setListOpen(true)} className="relative h-12 w-12 rounded-full bg-ink text-sm font-bold text-white shadow-lg" aria-label="メモ一覧">
          ✎<span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[#e0573f] px-1 text-[11px] leading-5">{openCount}</span>
        </button>
      </div>

      {/* 書く・直す */}
      {draft && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true">
          <button type="button" aria-label="閉じる" className="absolute inset-0 bg-black/30" onClick={() => setDraft(null)} />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-md rounded-t-[20px] bg-white px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 text-[#1f2422] shadow-2xl">
            <p className="text-[11px] text-[#7a817d]">{draft.note.path}</p>
            <b className="block truncate text-[15px]">{draft.note.text || "この地点"}</b>
            <div className="my-2 flex gap-1.5 overflow-x-auto pb-1">
              {draft.isNew &&
                CHIPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChips((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]))}
                    className={`h-8 flex-none rounded-full px-3 text-[13px] ${chips.includes(c) ? "bg-[#1f2422] text-white" : "bg-[#f1f2ef]"}`}
                  >
                    {c}
                  </button>
                ))}
            </div>
            <textarea
              autoFocus
              rows={4}
              value={draft.note.body}
              onChange={(e) => setDraft({ ...draft, note: { ...draft.note, body: e.target.value } })}
              placeholder="どう直したいか。音声入力でもOK"
              className="w-full rounded-xl border border-[#e3e6df] p-3 text-base leading-relaxed outline-none"
            />
            <div className="mt-2 flex gap-2">
              {!draft.isNew && (
                <>
                  <button type="button" className="h-12 rounded-xl px-3 text-sm text-[#b0443a]" onClick={() => (update(draft.note.id, () => null), setDraft(null))}>
                    削除
                  </button>
                  <button
                    type="button"
                    className="h-12 rounded-xl bg-[#f1f2ef] px-3 text-sm"
                    onClick={() => (update(draft.note.id, (n) => ({ ...n, status: n.status === "open" ? "done" : "open" })), setDraft(null))}
                  >
                    {draft.note.status === "open" ? "対応済み" : "未対応に戻す"}
                  </button>
                </>
              )}
              <button type="button" className="h-12 flex-1 rounded-xl bg-[#f1f2ef] text-sm font-semibold" onClick={() => setDraft(null)}>
                やめる
              </button>
              <button type="button" className="h-12 flex-1 rounded-xl bg-[#1f2422] text-sm font-semibold text-white" onClick={commitDraft}>
                {draft.isNew ? "保存" : "直す"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 一覧 */}
      {listOpen && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true">
          <button type="button" aria-label="閉じる" className="absolute inset-0 bg-black/30" onClick={() => setListOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 mx-auto flex h-[85dvh] max-w-md flex-col rounded-t-[20px] bg-white px-4 pt-3 text-[#1f2422] shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold">改善メモ（未対応 {openCount}）</h2>
              <button type="button" className="h-10 w-10 text-2xl text-[#7a817d]" onClick={() => setListOpen(false)} aria-label="閉じる">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {store.notes.length === 0 && <p className="py-10 text-center text-sm text-[#7a817d]">📍 を押して、気になった所に書いてください</p>}
              {[...new Set(store.notes.map((n) => n.path))].map((p) => (
                <section key={p} className="mt-3">
                  <h3 className="text-xs text-[#7a817d]">{p}</h3>
                  {store.notes
                    .filter((n) => n.path === p)
                    .map((n) => (
                      <div key={n.id} className="border-b border-[#eceee9] py-2.5">
                        <p className={`whitespace-pre-wrap text-[15px] leading-relaxed ${n.status === "done" ? "text-[#8a948e] line-through" : ""}`}>{n.body}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                          <button type="button" className="h-8 rounded-lg bg-[#f1f2ef] px-3" onClick={() => (setListOpen(false), router.push(n.path), setTimeout(() => window.scrollTo(0, Math.max(0, n.y - 200)), 400))}>
                            その画面へ
                          </button>
                          <button type="button" className="h-8 rounded-lg bg-[#f1f2ef] px-3" onClick={() => update(n.id, (x) => ({ ...x, status: x.status === "open" ? "done" : "open" }))}>
                            {n.status === "open" ? "対応済みにする" : "未対応に戻す"}
                          </button>
                          <button type="button" className="h-8 rounded-lg px-3 text-[#b0443a]" onClick={() => update(n.id, () => null)}>
                            削除
                          </button>
                        </div>
                      </div>
                    ))}
                </section>
              ))}
            </div>
            <div className="flex gap-2 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
              <button type="button" className="h-12 flex-1 rounded-xl bg-[#1f2422] text-sm font-semibold text-white disabled:opacity-40" disabled={!openCount} onClick={() => copy(true)}>
                共有して送る
              </button>
              <button type="button" className="h-12 flex-1 rounded-xl bg-[#f1f2ef] text-sm font-semibold disabled:opacity-40" disabled={!openCount} onClick={() => copy(false)}>
                まとめてコピー
              </button>
            </div>
            <p className="pb-3 text-[11px] text-[#7a817d]">送るのは未対応だけ。保存はこの端末のブラウザだけです。オフにするには URL に ?memo=0 を付けて開きます。</p>
          </div>
        </div>
      )}

      {msg && <span className="pointer-events-none fixed bottom-[calc(210px+env(safe-area-inset-bottom))] right-3 z-[75] rounded-full bg-[#1f2422] px-3 py-1.5 text-xs text-white">{msg}</span>}
    </div>
  );
}
