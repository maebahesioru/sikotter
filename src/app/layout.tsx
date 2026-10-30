import type { Metadata, Viewport } from "next";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Sikotter", template: "%s / Sikotter" },
  description: "Sikotter（シコッター）は、好き嫌いを隠さずに話せる国産SNSです。",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://sikotter.hikamers.app"),
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Sikotter",
    description: "好き嫌いを隠さずに話せる国産SNS",
    siteName: "Sikotter",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#15202b",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

const themeScript = `try{var t=localStorage.getItem('sikotter-theme');document.documentElement.setAttribute('data-theme',t&&['dim','dark','light'].indexOf(t)>=0?t:'dim');}catch(e){document.documentElement.setAttribute('data-theme','dim');}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" data-theme="dim" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
