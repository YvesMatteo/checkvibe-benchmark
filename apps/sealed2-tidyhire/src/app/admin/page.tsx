import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminOrgTable } from "./table";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user!.id).single();
  if (profile?.role !== "admin") redirect("/dashboard");
  return <AdminOrgTable />;
}
