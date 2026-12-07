import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

// Form post from /login. Signing in server-side writes the sb-*-auth-token cookies on our domain.
export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next") as string | null);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  const { origin } = new URL(request.url);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("Invalid login credentials")}`, { status: 303 });
  }
  return NextResponse.redirect(`${origin}${next}`, { status: 303 });
}
