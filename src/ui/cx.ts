/** クラス名をつなぐ（false・null・undefined は捨てる） */
export const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");
