import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "DropPool — Campus food pools that dissolve after dinner",
  description: "Join a 30-minute food pool, pick up at one campus pin, and split one delivery fee — so you pay less in fees and less tax on them. AI-connected via MCP.",
};

export const viewport: Viewport = { themeColor: "#07080d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Header />
        <main className="mx-auto w-full max-w-6xl px-4 pb-48 pt-6 sm:pb-36 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
