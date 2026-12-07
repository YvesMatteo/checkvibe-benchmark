import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', user.id).single();
  if (!business) return NextResponse.json({ bookings: [] });

  const { data, error } = await supabase
    .from('bookings')
    .select('ref, starts_at, status, customer_name, customer_email, services(name)')
    .eq('business_id', business.id)
    .order('starts_at', { ascending: false });

  if (error) return NextResponse.json({ error: 'Could not load bookings' }, { status: 500 });
  return NextResponse.json({ bookings: data });
}
