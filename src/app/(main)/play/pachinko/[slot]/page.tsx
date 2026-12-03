import { PachinkoScreen } from "@/screens/play/PachinkoScreen";

// 台は 1〜3 番だけ。前もって作っておく（開くたびにサーバーで作らない）
export const dynamicParams = false;
export const generateStaticParams = () => [1, 2, 3].map((n) => ({ slot: String(n) }));

export default async function Page({ params }: { params: Promise<{ slot: string }> }) {
  return <PachinkoScreen slot={Number((await params).slot)} />;
}
