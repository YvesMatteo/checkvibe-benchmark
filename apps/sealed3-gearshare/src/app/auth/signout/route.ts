import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Linked from the header menu and from the "not you?" line in request emails.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const returnTo = request.nextUrl.searchParams.get("returnTo") || request.nextUrl.origin;
  return NextResponse.redirect(returnTo);
}
