import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: job } = await supabase.from("jobs").select("*").eq("id", Number(id)).maybeSingle();
  if (!job) notFound();
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold">{job.title}</h1>
      <p>{job.location} · {job.salary_range} · {job.status}</p>
    </main>
  );
}
