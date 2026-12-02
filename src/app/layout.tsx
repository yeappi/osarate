import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import { FloatMemo } from "@/features/feedback/FloatMemo";
import { ToastProvider } from "@/ui";
import "./globals.css";

// 本文はゴシック、数値と名前は明朝（デザインボード「白」）
const sans = Noto_Sans_JP({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-noto-sans", preload: false });
const serif = Noto_Serif_JP({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-noto-serif", preload: false });

const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "推されーと",
  description: "シールを集めて、貼って、贈り合うシール帳アプリ",
  openGraph: { siteName: "推されーと", images: ["/og.png"], type: "website", locale: "ja_JP" },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" data-theme="shiro" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
        <FloatMemo />
      </body>
    </html>
  );
}
