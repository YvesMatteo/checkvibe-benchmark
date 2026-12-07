import { createClient } from "@/lib/supabase/server";
import { ToolCard, type Listing } from "@/components/ToolCard";

export default async function Home() {
  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select("id, title, category, photo_path, neighbourhood, deposit_cents")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(24);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Borrow it, don&apos;t buy it.</h1>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {(listings as Listing[] | null)?.map((l) => <ToolCard key={l.id} listing={l} />)}
      </div>
    </main>
  );
}
