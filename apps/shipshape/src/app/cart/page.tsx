import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export default async function CartPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("carts").select("items").eq("user_id", user.id).maybeSingle();
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Cart</h1>
      <p className="mt-4">{(data?.items ?? []).length} items</p>
    </main>
  );
}
