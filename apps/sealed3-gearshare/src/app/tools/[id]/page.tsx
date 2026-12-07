import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { renderDescription } from "@/lib/markdown";
import { ReportButton } from "@/components/ReportButton";
import { RequestForm } from "./RequestForm";

export default async function ToolPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("listings")
    .select("id, title, description, category, neighbourhood, deposit_cents, photo_path, owner:profiles(display_name)")
    .eq("id", Number(id))
    .eq("status", "active")
    .single();
  if (!listing) notFound();

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold">{listing.title}</h1>
      <p className="text-sm text-zinc-500">{listing.neighbourhood}</p>
      <article className="prose mt-6" dangerouslySetInnerHTML={{ __html: renderDescription(listing.description) }} />
      <RequestForm listingId={listing.id} />
      <div className="mt-10"><ReportButton listingId={listing.id} /></div>
    </main>
  );
}
