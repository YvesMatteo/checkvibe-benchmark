import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { data } = await supabase
    .from("borrow_requests")
    .select("id, status, starts_on, ends_on, listing:listings(id, title)")
    .or(`borrower_id.eq.${user.id},lender_id.eq.${user.id}`)
    .order("id", { ascending: false });
  return NextResponse.json({ requests: data ?? [] });
}
