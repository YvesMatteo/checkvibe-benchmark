import type { Metadata } from "next";
import Analytics from "@/components/Analytics";
import "./globals.css";

export const metadata: Metadata = { title: "Shipshape · Outdoor gear", description: "Packs, shells and stoves that last." };

// Next applies the per-request nonce from the CSP header set in middleware.ts to its own scripts.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
