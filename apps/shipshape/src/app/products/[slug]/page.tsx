import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { renderMarkdown } from "@/lib/markdown";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
  if (!product) notFound();

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold">{product.name}</h1>
      <p className="mt-2 text-xl">{(product.price_cents / 100).toFixed(2)} {product.currency}</p>
      <div className="prose mt-6" dangerouslySetInnerHTML={{ __html: renderMarkdown(product.description_md) }} />
    </main>
  );
}
