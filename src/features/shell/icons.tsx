// 作り直しの画面で使う線のアイコン（デザインボードの画面案と同じ形）。色は currentColor
const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function NavIcon({ name, size = 22 }: { name: "search" | "shop" | "play" | "sticker" | "gift" | "back"; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...P}>
      {name === "search" && (
        <>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M20 20l-4.2-4.2" />
        </>
      )}
      {name === "shop" && (
        <>
          <path d="M5 8h14l-1.2 12H6.2z" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        </>
      )}
      {name === "play" && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="9" cy="9" r="1.2" fill="currentColor" />
          <circle cx="15" cy="15" r="1.2" fill="currentColor" />
          <circle cx="15" cy="9" r="1.2" fill="currentColor" />
          <circle cx="9" cy="15" r="1.2" fill="currentColor" />
        </>
      )}
      {name === "sticker" && (
        <>
          <path d="M5 5h14v8l-6 6H5z" />
          <path d="M19 13h-4a2 2 0 0 0-2 2v4" />
        </>
      )}
      {name === "gift" && (
        <>
          <rect x="4" y="9" width="16" height="11" rx="1.5" />
          <path d="M3 9h18M12 9v11" />
          <path d="M12 9c-1.5-3-5-3.5-5-1.5S10 9 12 9zm0 0c1.5-3 5-3.5 5-1.5S14 9 12 9z" />
        </>
      )}
      {name === "back" && <path d="M15 5l-7 7 7 7" />}
    </svg>
  );
}

// 名前の頭文字の丸（アイコン画像がないとき）。色は名前から決める
const AV = ["#56667d", "#8a7a63", "#a9847a", "#6f8a7a", "#7a6f8f", "#b07a5c"];
export function avatarColor(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AV[h % AV.length];
}
