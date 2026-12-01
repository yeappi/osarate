import { describe, expect, it } from "vitest";
import { cleanPath, exportMemos, parseStore, type MemoNote } from "./model";

const note = (p: Partial<MemoNote>): MemoNote => ({
  id: "a", path: "/me", x: 10, y: 20, vw: 390, vh: 844, selector: "main > button", text: "編集",
  body: "ボタンを大きく", status: "open", createdAt: "2026-12-02T00:00:00Z", updatedAt: "2026-12-02T00:00:00Z", ...p,
});

describe("浮かぶメモ", () => {
  it("壊れた保存データは空として扱う", () => {
    expect(parseStore("{")).toEqual({ version: 1, notes: [] });
    expect(parseStore(null).notes).toHaveLength(0);
  });
  it("memo= を外したURLで画面をまとめる", () => {
    expect(cleanPath("/shop", "?memo=1&tab=book")).toBe("/shop?tab=book");
    expect(cleanPath("/me", "?memo=1")).toBe("/me");
  });
  it("未対応だけを画面ごとに書き出す", () => {
    const t = exportMemos([note({}), note({ id: "b", status: "done", body: "済み" }), note({ id: "c", path: "/shop", body: "値段を上に" })], "https://x");
    expect(t).toContain("## /me");
    expect(t).toContain("## /shop");
    expect(t).toContain("ボタンを大きく");
    expect(t).not.toContain("済み");
  });
});
