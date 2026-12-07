import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ResumeUploader } from "@/components/ResumeUploader";

export default async function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("candidates").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();

  return (
    <main className="mx-auto max-w-3xl px-6 py-10" data-candidate={c.id}>
      <h1 className="text-2xl font-semibold">{c.full_name}</h1>
      <p>{c.email} · {c.phone}</p>
      <p>Stage: {c.stage}</p>
      <p>Expected salary: {c.expected_salary}</p>
      <ResumeUploader orgId={c.org_id} candidateId={c.id} />
    </main>
  );
}
