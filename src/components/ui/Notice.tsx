// 画面の中に置くお知らせ。error：失敗の理由と次にすること／ok：できた／info：前もって知っておくこと
export function Notice({ kind = "info", children }: { kind?: "error" | "ok" | "info"; children: React.ReactNode }) {
  const tone = kind === "error" ? "bg-accent-soft text-accent-ink" : kind === "ok" ? "bg-mint-soft text-mint" : "bg-fill text-sub";
  return (
    <p role={kind === "error" ? "alert" : undefined} className={`rounded-l px-3.5 py-3 text-[12.5px] leading-relaxed ${tone}`}>
      {children}
    </p>
  );
}
