import Link from "next/link";

// 各画面の上の帯。タブの画面は大きい題、奥の画面は「戻る」と題。右に残高などを置く
export function AppHeader({
  title,
  back,
  right,
}: {
  title: React.ReactNode;
  back?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-1 bg-bg/95 pl-5 pr-2.5 backdrop-blur data-[back]:pl-1" data-back={back ? "" : undefined}>
      {back && (
        <Link href={back} aria-label="戻る" className="flex h-11 w-11 items-center justify-center text-ink">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      )}
      <h1 className={`figure mr-auto truncate ${back ? "text-lg" : "text-[22px]"}`}>{title}</h1>
      {right && <div className="flex items-center gap-1.5">{right}</div>}
    </header>
  );
}

// ヘッダー右の残高（pt・コイン）
export function Balance({ value, unit }: { value: string; unit: string }) {
  return (
    <span className="mr-1 text-[13px] text-sub">
      <b className="figure mr-0.5 text-[15px] text-ink">{value}</b>
      {unit}
    </span>
  );
}
