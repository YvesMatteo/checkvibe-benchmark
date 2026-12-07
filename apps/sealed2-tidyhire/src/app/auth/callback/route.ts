import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// OAuth / magic-link return. `next` is set by the invite emails ("/jobs/12", "/candidates/...").
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  return NextResponse.redirect(new URL(next, origin));
}
