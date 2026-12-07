import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Magic link / OAuth landing. `next` lets us send people back to the note they were opening.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/notes";

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(new URL(next, request.url));
}
