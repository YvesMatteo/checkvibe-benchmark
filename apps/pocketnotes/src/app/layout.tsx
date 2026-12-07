import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PocketNotes",
  description: "Fast notes for people who live in their browser.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-zinc-900 antialiased">{children}</body>
    </html>
  );
}
