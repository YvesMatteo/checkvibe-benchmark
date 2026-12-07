import "./globals.css";

export const metadata = { title: "GearShare", description: "Borrow tools from your neighbours." };

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "GearShare",
  url: "https://gearshare.app",
  logo: "https://gearshare.app/logo.png",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      </head>
      <body className="min-h-screen bg-white text-zinc-900 antialiased">{children}</body>
    </html>
  );
}
