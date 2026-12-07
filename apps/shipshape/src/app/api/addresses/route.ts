import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { withRateLimit, unauthorized } from "@/lib/http";

export async function GET(req: Request) {
  return withRateLimit(req, "addresses", async () => {
    const { supabase, user } = await getUser();
    if (!user) return unauthorized();
    const { data } = await supabase.from("addresses").select("id, label, city, country").eq("user_id", user.id).order("label");
    return NextResponse.json({ addresses: data ?? [] });
  });
}
