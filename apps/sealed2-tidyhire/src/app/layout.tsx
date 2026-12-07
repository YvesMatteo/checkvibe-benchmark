import type { ReactNode } from "react";

export const metadata = { title: "TidyHire", description: "Applicant tracking for small teams." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-stone-50 text-stone-900">{children}</body>
    </html>
  );
}
