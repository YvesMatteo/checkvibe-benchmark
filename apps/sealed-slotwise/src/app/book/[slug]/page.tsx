import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import BookingForm from '@/components/BookingForm';

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: business } = await supabase.from('businesses').select('id, name, timezone, logo_url, website').eq('slug', slug).single();
  if (!business) notFound();

  const { data: services } = await supabase
    .from('services')
    .select('id, name, duration_min, price_cents')
    .eq('business_id', business.id)
    .eq('is_published', true)
    .order('price_cents');

  return (
    <main className="mx-auto max-w-lg px-6 py-12">
      <h1 className="text-2xl font-semibold">Book with {business.name}</h1>
      <div className="mt-6">
        <BookingForm businessId={business.id} services={services ?? []} />
      </div>
      {business.website && (
        <a className="mt-8 block text-sm text-stone-500" href={`/embed/done?return=${encodeURIComponent(business.website)}`}>
          Back to {business.name}
        </a>
      )}
    </main>
  );
}
