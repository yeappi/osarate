import { Button } from "@/ui";

/** ログインしていない人が、シェアされた画面を見ているときの上の帯 */
export function GuestBar() {
  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-2 bg-paper/95 px-5 backdrop-blur">
      <b className="mr-auto font-figure text-lg font-semibold tracking-[0.06em]">推されーと</b>
      <Button href="/login" kind="secondary" size="sm">
        ログイン
      </Button>
      <Button href="/signup" size="sm">
        はじめる
      </Button>
    </div>
  );
}
