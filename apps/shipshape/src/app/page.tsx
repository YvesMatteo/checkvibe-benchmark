import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 60;

export default async function Home() {
  const supabase = await createClient();
  const { data: products } = await supabase
    .from("products")
    .select("slug, name, price_cents, currency, image_path")
    .eq("is_active", true)
    .order("name");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: (products ?? []).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `/products/${p.slug}` })),
  };

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="text-3xl font-semibold">Gear that lasts</h1>
      <ul className="mt-8 grid grid-cols-3 gap-6">
        {products?.map((p) => (
          <li key={p.slug}>
            <Link href={`/products/${p.slug}`}>{p.name}</Link>
            <p>{(p.price_cents / 100).toFixed(2)} {p.currency}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
