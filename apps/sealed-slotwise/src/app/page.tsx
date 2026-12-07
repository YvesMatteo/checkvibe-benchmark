import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export default async function Home() {
  const supabase = await createClient();
  const { data: featured } = await supabase.from('businesses').select('slug, name, logo_url').limit(6);

  return (
    <main className="mx-auto max-w-4xl px-6 py-20">
      <h1 className="text-5xl font-bold tracking-tight">Bookings that run themselves.</h1>
      <p className="mt-4 text-lg text-stone-600">A booking page, intake forms and reminders for your studio. €12/month.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/login" className="rounded bg-violet-600 px-5 py-3 text-white">Start free</Link>
      </div>
      <section className="mt-16 grid grid-cols-3 gap-4">
        {featured?.map((b) => (
          <Link key={b.slug} href={`/book/${b.slug}`} className="rounded border bg-white p-4">
            {b.name}
          </Link>
        ))}
      </section>
    </main>
  );
}
