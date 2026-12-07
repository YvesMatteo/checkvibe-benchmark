import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function GET(_req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // use admin client so the join on services/businesses works regardless of policies
  const { data: booking } = await supabaseAdmin
    .from('bookings')
    .select('ref, starts_at, status, customer_name, customer_email, customer_phone, notes, price_paid_cents, services(name, duration_min), businesses(name, address, vat_number)')
    .eq('ref', ref)
    .single();

  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ receipt: booking });
}
