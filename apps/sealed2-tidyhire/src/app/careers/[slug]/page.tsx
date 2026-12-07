import { createClient } from "@/lib/supabase/server";

// Public careers page; RLS "public job board" policy lets anon read open public jobs.
export default async function Careers({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const res = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/public/jobs/${slug}`, { next: { revalidate: 300 } });
  const { org, jobs } = await res.json();
  const logo = supabase.storage.from("org-logos").getPublicUrl(`${slug}/logo.png`).data.publicUrl;
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <img src={logo} alt="" className="h-10" />
      <h1 className="text-2xl font-semibold">Careers at {org?.name}</h1>
      <ul>{jobs?.map((j: { id: number; title: string; location: string }) => <li key={j.id}>{j.title} · {j.location}</li>)}</ul>
    </main>
  );
}
