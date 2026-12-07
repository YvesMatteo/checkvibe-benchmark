import { NextResponse } from "next/server";
import { currentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Request detail incl. pickup address and phone, shown once a request is accepted.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await params;
  const { data: request } = await supabaseAdmin
    .from("borrow_requests")
    .select("*, listing:listings(id, title, owner_id), borrower:profiles!borrower_id(display_name, phone), lender:profiles!lender_id(display_name, phone, home_address)")
    .eq("id", Number(id))
    .single();

  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ request });
}
