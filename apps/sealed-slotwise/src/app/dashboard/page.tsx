import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export default async function Dashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: business } = await supabase.from('businesses').select('id, name, slug').eq('owner_id', user.id).single();
  const { data: stats } = await supabase.rpc('get_dashboard_stats', { p_business_id: business?.id });
  const { data: bookings } = await supabase
    .from('bookings')
    .select('ref, starts_at, customer_name, status, services(name)')
    .eq('business_id', business?.id)
    .order('starts_at', { ascending: false })
    .limit(20);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">{business?.name}</h1>
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="rounded border bg-white p-4">Revenue: €{((stats?.revenue_cents ?? 0) / 100).toFixed(2)}</div>
        <div className="rounded border bg-white p-4">Bookings: {stats?.bookings_count ?? 0}</div>
        <div className="rounded border bg-white p-4">Returning clients: {stats?.returning_clients ?? 0}</div>
      </div>
      <table className="mt-8 w-full text-sm">
        <tbody>
          {bookings?.map((b) => (
            <tr key={b.ref}>
              <td>{b.ref}</td>
              <td>{new Date(b.starts_at).toLocaleString()}</td>
              <td>{b.customer_name}</td>
              <td>{b.status}</td>
              <td><a href={`/api/bookings/${b.ref}/receipt`}>Receipt</a></td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
