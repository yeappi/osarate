// 見比べる画面の一覧（画面を作り直したら、ここに足す）。data は scenes.tsx の base に上書きする
import type { Scene } from "./scenes";
import * as D from "./data";
import { StickersScreen } from "@/screens/stickers/StickersScreen";
import { BagScreen } from "@/screens/stickers/BagScreen";
import { StorageScreen } from "@/screens/stickers/StorageScreen";
import { GiftsScreen } from "@/screens/stickers/GiftsScreen";
import { ShopScreen } from "@/screens/shop/ShopScreen";
import { ItemScreen } from "@/screens/shop/ItemScreen";
import { SearchScreen } from "@/screens/search/SearchScreen";
import { ProfileScreen } from "@/screens/profile/ProfileScreen";
import { PlayScreen } from "@/screens/play/PlayScreen";
import { PrizesScreen } from "@/screens/play/PrizesScreen";
import { DexScreen } from "@/screens/dex/DexScreen";
import { BookScreen } from "@/screens/book/BookScreen";
import { GiveScreen } from "@/screens/gift/GiveScreen";
import { LoginForm } from "@/screens/auth/AuthForms";
import AuthLayout from "@/app/(auth)/layout";
import { CatsScreen } from "@/screens/play/CatsScreen";
import { PachinkoScreen } from "@/screens/play/PachinkoScreen";
import { SlotScreen } from "@/screens/play/SlotScreen";
import { AdminGrant, AdminHome, AdminStickers } from "@/screens/admin/AdminScreens";

const admin = { "client/queries:useMe": { ...D.ME, wallet: { ...D.ME.wallet, is_admin: true } }, "client/queries:useReports": [], "client/queries:useAllTypes": { stickerTypes: [], bookTypes: [] } };

const spin = { "minigame/queries:useMachineBoard": D.MACHINES, "minigame/queries:useSpinConfig": { cost: 4, max: 10, rateIn: 4, rateOut: 0.25 } };

export const SCREENS: Scene[] = [
  { id: "N01", mock: "N01-sticker-tab", path: "/stickers", node: () => <StickersScreen /> },
  { id: "N02", mock: "N02-bag", path: "/bag", data: { "client/queries:useStickers": D.PACKS, "client/queries:useStorage": [] }, node: () => <BagScreen /> },
  { id: "N05", mock: "N05-stock", path: "/stickers/storage", data: { "client/queries:useStorage": D.STORAGE }, node: () => <StorageScreen /> },
  { id: "N08", mock: "N08-bag-gifts", path: "/gifts", data: { "client/queries:useTransfers": D.TRANSFERS, "client/queries:useStorage": D.STORAGE }, node: () => <GiftsScreen /> },
  { id: "S01", mock: "S01-shop", path: "/shop", data: { "client/queries:useListings": D.SHOP }, node: () => <ShopScreen /> },
  { id: "S02", mock: "S02-shop-item", path: "/shop/item", search: "id=1", data: { "client/queries:useListings": D.SHOP }, node: () => <ItemScreen id={1} /> },
  { id: "N03", mock: "N03-search", path: "/search", data: { "client/queries:useRanking": D.RANKING }, node: () => <SearchScreen /> },
  {
    id: "P01",
    mock: "P01-my-card",
    path: "/me",
    data: { "client/queries:useFollowStats": { following: 86, followers: 128, isFollowing: false }, "client/queries:useShowcase": D.SHOWCASE, "client/queries:useSetting": { w: 390, h: 760 } },
    node: () => <ProfileScreen profile={D.ME.profile} />,
  },
  {
    id: "H01",
    mock: "H01-first-card",
    path: "/me",
    data: { "client/queries:useFollowStats": { following: 0, followers: 0, isFollowing: false }, "client/queries:useShowcase": { ...D.SHOWCASE, background: [], top3: [] }, "client/queries:useSetting": { w: 390, h: 760 } },
    node: () => <ProfileScreen profile={D.ME.profile} />,
  },
  { id: "H02", mock: "H02-first-sticker-tab", path: "/stickers", data: { "client/queries:useStickers": [] }, node: () => <StickersScreen /> },
  { id: "M01", mock: "M01-admin", path: "/admin", data: admin, node: () => <AdminHome /> },
  { id: "M02", mock: "M02-admin-sticker", path: "/admin/stickers", data: admin, node: () => <AdminStickers /> },
  { id: "M06", mock: "M06-admin-grant", path: "/admin/grant", data: admin, node: () => <AdminGrant /> },
  { id: "Y01", mock: "Y01-play", path: "/play", data: spin, node: () => <PlayScreen /> },
  { id: "Y03", mock: "Y03-prizes", path: "/play/prizes", data: { "client/queries:useListings": D.PRIZES, "client/queries:useMailStatus": { has_email: true, pending_email: null, hold: null } }, node: () => <PrizesScreen /> },
  { id: "D01", mock: "D01-dex", path: "/dex/main", data: { "client/queries:useDex": D.DEX }, node: () => <DexScreen slug="main" /> },
  {
    id: "B01",
    mock: "B01-book-view",
    path: "/stickers/books/b1",
    data: { "client/queries:useBook": { book: { ...D.BOOKS[0], type: { ...D.BOOKS[0].type, page_w: 360, page_h: 480 } }, items: D.SHOWCASE.background.slice(0, 4).map((b) => ({ ...b, page: 1, y: b.y % 400 })) }, "client/queries:useBookLikes": { liked: false, count: 3 } },
    node: () => <BookScreen id="b1" />,
  },
  { id: "G02", mock: "G02-present", path: "/give", search: "id=o1&kind=present", data: { "client/queries:useStickers": D.STORAGE }, node: () => <GiveScreen id="o1" /> },
  { id: "A01", mock: "A01-login", path: "/login", bare: true, node: () => <AuthLayout><LoginForm /></AuthLayout> },
  {
    id: "Y06",
    mock: "Y06-play-cats",
    path: "/play/cats/1",
    data: spin,
    node: () => <CatsScreen slot={1} />,
  },
  { id: "Y02", mock: "Y02-play", path: "/play/pachinko/1", node: () => <PachinkoScreen slot={1} /> },
  { id: "Y04", mock: "Y04-play-slot", path: "/play/slot/1", node: () => <SlotScreen slot={1} /> },
];
