import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Dashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memberships } = await supabase.from("org_members").select("org_id, role, orgs(name)").eq("user_id", user.id);
  const orgIds = (memberships ?? []).map((m) => m.org_id);
  const { data: jobs } = await supabase.from("jobs").select("id, title, status").in("org_id", orgIds);
  const { data: candidates } = await supabase.from("candidates").select("id, full_name, stage").in("org_id", orgIds);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Pipeline</h1>
      <section className="mt-6">
        <h2 className="font-medium">Jobs</h2>
        <ul>{jobs?.map((j) => <li key={j.id}><Link href={`/jobs/${j.id}`}>{j.title}</Link> · {j.status}</li>)}</ul>
      </section>
      <section className="mt-6">
        <h2 className="font-medium">Candidates</h2>
        <ul>{candidates?.map((c) => <li key={c.id}><Link href={`/candidates/${c.id}`}>{c.full_name}</Link> · {c.stage}</li>)}</ul>
      </section>
      <Link href="/settings" className="mt-8 inline-block underline">Settings</Link>
    </main>
  );
}
