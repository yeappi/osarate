import { renderToStaticMarkup } from "react-dom/server";
import MainLayout from "@/app/(main)/layout";
import StickersPage from "@/app/(main)/stickers/page";
import BagPage from "@/app/(main)/bag/page";
import ShopPage from "@/app/(main)/shop/page";
import SearchPage from "@/app/(main)/search/page";
import { PachiPage, PrizePage } from "@/minigame/PachiPage";
import MePage from "@/app/(main)/me/page";
import StoragePage from "@/app/(main)/stickers/storage/page";
import GiftsPage from "@/app/(main)/gifts/page";
import DexPage from "@/app/(main)/dex/[slug]/page";
import { BOOKS, ME, QUESTS, MACHINES, PRIZES, RANKING, SEALED, SHOP, SHOWCASE, STORAGE, TRANSFERS, UNITS, DEX } from "./data";

// 画面案の ID → 本物の画面。path は usePathname が返す値
type Scene = { id: string; mock: string; path: string; search?: string; params?: Record<string, string>; data?: Record<string, unknown>; node: () => JSX.Element };

const base: Record<string, unknown> = {
  "client/queries:useMe": ME,
  "client/queries:useStarterOptions": { chosen: true },
  "client/queries:useUnreadGifts": 2,
  "client/queries:useQuests": QUESTS,
  "client/queries:useBooks": BOOKS,
};

export const scenes: Scene[] = [
  {
    id: "N01",
    mock: "N01-sticker-tab",
    path: "/stickers",
    data: { "client/queries:useStickers": SEALED },
    node: () => (
      <MainLayout>
        <StickersPage />
      </MainLayout>
    ),
  },
  {
    id: "N02",
    mock: "N02-bag",
    path: "/bag",
    data: { "client/queries:useStickers": [
      { ...SEALED[0], type_id: 0, type: { ...SEALED[0].type, name: "印のパック" } },
      { ...SEALED[1], type_id: 1, type: { ...SEALED[1].type, name: "夜のパック" } },
      { ...SEALED[2], type_id: 2, type: { ...SEALED[2].type, name: "桜のパック" } },
    ], "client/queries:useStorage": [] },
    node: () => (
      <MainLayout>
        <BagPage />
      </MainLayout>
    ),
  },
  { id: "S01", mock: "S01-shop", path: "/shop", data: { "client/queries:useListings": SHOP }, node: () => <MainLayout><ShopPage /></MainLayout> },
  { id: "N03", mock: "N03-search", path: "/search", data: { "client/queries:useRanking": RANKING }, node: () => <MainLayout><SearchPage /></MainLayout> },
  {
    id: "Y01",
    mock: "Y01-play",
    path: "/play",
    data: { "minigame/queries:useMachineBoard": MACHINES, "minigame/queries:useSpinConfig": { cost: 4, max: 10, rateIn: 4, rateOut: 0.25 } },
    node: () => <MainLayout><PachiPage /></MainLayout>,
  },
  {
    id: "Y03",
    mock: "Y03-prizes",
    path: "/play/prizes",
    data: { "client/queries:useListings": PRIZES, "client/queries:useMailStatus": { has_email: true, pending_email: null, hold: null } },
    node: () => <MainLayout><PrizePage /></MainLayout>,
  },
  {
    id: "P01",
    mock: "P01-my-card",
    path: "/me",
    data: {
      "client/queries:useFollowStats": { following: 86, followers: 128, isFollowing: false },
      "client/queries:useShowcase": SHOWCASE,
      "client/queries:useSetting": { w: 390, h: 760 },
    },
    node: () => <MainLayout><MePage /></MainLayout>,
  },
  { id: "N05", mock: "N05-stock", path: "/stickers/storage", data: { "client/queries:useStorage": STORAGE, "client/queries:useStickers": SEALED }, node: () => <MainLayout><StoragePage /></MainLayout> },
  { id: "N08", mock: "N08-bag-gifts", path: "/gifts", data: { "client/queries:useTransfers": TRANSFERS, "client/queries:useStickers": SEALED, "client/queries:useStorage": STORAGE }, node: () => <MainLayout><GiftsPage /></MainLayout> },
  { id: "D01", mock: "D01-dex", path: "/dex/main", params: { slug: "main" }, data: { "client/queries:useDex": DEX }, node: () => <MainLayout><DexPage /></MainLayout> },
];

const g = globalThis as Record<string, unknown>;
export function render(s: Scene) {
  g.__path = s.path;
  g.__search = s.search ?? "";
  g.__params = s.params ?? {};
  const data = { ...base, ...s.data };
  g.__q = (key: string, args: unknown[]) => {
    let d = data[key];
    if (key === "minigame/queries:usePlayUnits") d = (UNITS as Record<string, unknown>)[args[0] as string];
    if (key.endsWith("useSpinConfig")) return d;
    return { data: d, error: undefined, fresh: true, mutate() {} };
  };
  return renderToStaticMarkup(s.node());
}
