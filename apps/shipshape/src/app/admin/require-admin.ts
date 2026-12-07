import "server-only";
import { getUser } from "@/lib/supabase/server";

export async function requireAdmin() {
  const { supabase, user } = await getUser();
  if (!user) throw new Error("Unauthorized");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") throw new Error("Forbidden");
  return user;
}
