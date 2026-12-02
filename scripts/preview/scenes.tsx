import { renderToStaticMarkup } from "react-dom/server";
import MainLayout from "@/app/(main)/layout";
import * as D from "./data";
import { SCREENS } from "./screens";

// 画面案の ID → 本物の画面。path は usePathname が返す値
export type Scene = { id: string; mock: string; path: string; search?: string; params?: Record<string, string>; data?: Record<string, unknown>; node: () => React.ReactElement; bare?: boolean };

const base: Record<string, unknown> = {
  "client/queries:useMe": D.ME,
  "client/queries:useStarterOptions": { chosen: true },
  "client/queries:useUnreadGifts": 2,
  "client/queries:useQuests": D.QUESTS,
  "client/queries:useBooks": D.BOOKS,
  "client/queries:useStickers": D.SEALED,
};

export const scenes: Scene[] = SCREENS;

const g = globalThis as Record<string, unknown>;
export function render(s: Scene) {
  g.__path = s.path;
  g.__search = s.search ?? "";
  g.__params = s.params ?? {};
  const data = { ...base, ...s.data };
  g.__q = (key: string, args: unknown[]) => {
    let d = data[key];
    if (key === "minigame/queries:usePlayUnits") d = (D.UNITS as Record<string, unknown>)[args[0] as string];
    if (key.endsWith("useSpinConfig")) return d;
    return { data: d, error: undefined, fresh: true, mutate() {} };
  };
  return renderToStaticMarkup(s.bare ? s.node() : <MainLayout>{s.node()}</MainLayout>);
}
