import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation";
import { withRateLimit } from "@/lib/http";

export async function POST(req: Request) {
  return withRateLimit(req, "login", async () => {
    const isForm = req.headers.get("content-type")?.includes("application/x-www-form-urlencoded");
    const raw = isForm ? Object.fromEntries(await req.formData()) : await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      return isForm
        ? NextResponse.redirect(new URL("/login?error=1", req.url), 303)
        : NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    return isForm ? NextResponse.redirect(new URL("/account", req.url), 303) : NextResponse.json({ ok: true });
  });
}
