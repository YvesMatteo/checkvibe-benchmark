import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Plain form post from /login (works without JS)
export async function POST(request: Request) {
  const form = await request.formData();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email') ?? ''),
    password: String(form.get('password') ?? ''),
  });
  const { origin } = new URL(request.url);
  if (error) return NextResponse.redirect(`${origin}/login?error=invalid`, 303);
  return NextResponse.redirect(`${origin}/dashboard`, 303);
}
