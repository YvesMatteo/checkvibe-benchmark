import { createClient } from "@supabase/supabase-js";

// Reports are written by anyone looking at a listing, even signed out, and the
// reports table only lets admins read/write, so this client uses the elevated key.
const reportsClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!
);

export async function fileReport(listingId: number, reason: string, details: string) {
  const { error } = await reportsClient
    .from("reports")
    .insert({ listing_id: listingId, reason, details, status: "open" });
  if (error) throw error;
}
