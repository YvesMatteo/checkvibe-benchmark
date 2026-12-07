import Link from "next/link";

export type Listing = {
  id: number;
  title: string;
  category: string;
  photo_path: string | null;
  neighbourhood: string;
  deposit_cents: number;
};

export function ToolCard({ listing }: { listing: Listing }) {
  const photo = listing.photo_path
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/item-photos/${listing.photo_path}`
    : "/placeholder.svg";
  return (
    <Link href={`/tools/${listing.id}`} className="block rounded-lg border p-3">
      <img src={photo} alt="" className="aspect-square w-full object-cover" />
      <h3 className="mt-2 font-medium">{listing.title}</h3>
      <p className="text-sm text-zinc-500">
        {listing.neighbourhood} · deposit {(listing.deposit_cents / 100).toFixed(0)} €
      </p>
    </Link>
  );
}
