import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Invoicely", description: "Invoicing for freelancers." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
