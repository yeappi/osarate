// まだ何もないとき。理由を一文で言い、次の行き先を1〜2個置く（「空です」で終わらせない）
export function Empty({ title, body, children }: { title: string; body?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <b className="figure text-[19px]">{title}</b>
      {body && <p className="mt-2 text-[13px] leading-relaxed text-sub">{body}</p>}
      {children && <div className="mt-5 flex w-full max-w-[320px] gap-2.5 [&>*]:flex-1">{children}</div>}
    </div>
  );
}
