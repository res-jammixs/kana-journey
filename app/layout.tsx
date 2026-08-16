import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kana Journey — Learn Hiragana & Everyday Japanese",
  description: "A calm, gamified path from your first hiragana to simple Japanese conversation.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
