// スロットの絵柄（ドット絵。マイジャグルⅥ の画面案と同じ形）。12×12 のマスで描く
export type Sym = "seven" | "bar" | "bell" | "grape" | "cherry" | "replay" | "piero";

const R = ({ x, y, w = 1, h = 1, c }: { x: number; y: number; w?: number; h?: number; c: string }) => <rect x={x} y={y} width={w} height={h} fill={c} />;

const ART: Record<Sym, React.ReactNode> = {
  seven: (
    <>
      <R x={2} y={1} w={8} h={1} c="#f08a8a" />
      <R x={2} y={2} w={8} h={2} c="#e3262b" />
      <R x={7} y={4} w={3} h={2} c="#e3262b" />
      <R x={6} y={6} w={3} h={2} c="#e3262b" />
      <R x={5} y={8} w={3} h={3} c="#e3262b" />
    </>
  ),
  bar: (
    <>
      <R x={1} y={3} w={10} h={6} c="#1b1b1d" />
      <R x={2} y={4} w={8} h={4} c="#f3efe4" />
      <R x={3} y={5} w={6} h={2} c="#1b1b1d" />
    </>
  ),
  bell: (
    <>
      <R x={5} y={1} w={2} h={1} c="#b8860b" />
      <R x={4} y={2} w={4} h={2} c="#e8b923" />
      <R x={3} y={4} w={6} h={4} c="#f2c938" />
      <R x={2} y={8} w={8} h={2} c="#e8b923" />
      <R x={5} y={10} w={2} h={1} c="#b8860b" />
    </>
  ),
  grape: (
    <>
      <R x={6} y={1} w={2} h={2} c="#3a9a4a" />
      <R x={3} y={3} w={6} h={3} c="#7a3fb8" />
      <R x={4} y={6} w={4} h={2} c="#7a3fb8" />
      <R x={5} y={8} w={2} h={2} c="#7a3fb8" />
      <R x={4} y={4} w={1} h={1} c="#b98ae6" />
    </>
  ),
  cherry: (
    <>
      <R x={5} y={1} w={3} h={1} c="#3a9a4a" />
      <R x={4} y={2} w={1} h={4} c="#3a9a4a" />
      <R x={8} y={2} w={1} h={4} c="#3a9a4a" />
      <R x={2} y={6} w={4} h={4} c="#e3262b" />
      <R x={7} y={6} w={4} h={4} c="#e3262b" />
    </>
  ),
  replay: (
    <>
      <R x={1} y={3} w={10} h={6} c="#2f6fd6" />
      <R x={3} y={5} w={6} h={2} c="#ffffff" />
      <R x={5} y={6} w={2} h={2} c="#2f6fd6" />
    </>
  ),
  piero: (
    <>
      <R x={3} y={1} w={6} h={3} c="#2f6fd6" />
      <R x={3} y={4} w={6} h={6} c="#f3efe4" />
      <R x={4} y={5} w={1} h={1} c="#1b1b1d" />
      <R x={7} y={5} w={1} h={1} c="#1b1b1d" />
      <R x={5} y={7} w={2} h={2} c="#e3262b" />
    </>
  ),
};

export function SlotSymbol({ s, className }: { s: Sym; className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" aria-label={s}>
      {ART[s]}
    </svg>
  );
}
