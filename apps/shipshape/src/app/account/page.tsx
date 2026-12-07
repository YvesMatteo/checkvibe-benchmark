import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export default async function AccountPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const [{ data: orders }, { data: addresses }] = await Promise.all([
    supabase.from("orders").select("id, status, total_cents, currency, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("addresses").select("id, label, city, country").eq("user_id", user.id),
  ]);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Your orders</h1>
      <ul className="mt-4">{orders?.map((o) => <li key={o.id}>{o.created_at.slice(0, 10)} · {o.status} · {(o.total_cents / 100).toFixed(2)} {o.currency}</li>)}</ul>
      <h2 className="mt-10 text-xl font-semibold">Addresses</h2>
      <ul className="mt-4">{addresses?.map((a) => <li key={a.id}>{a.label} · {a.city}, {a.country}</li>)}</ul>
    </main>
  );
}
