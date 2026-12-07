import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NotesView from "./NotesView";

export default async function NotesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: notebooks } = await supabase.from("notebooks").select("id, title").order("created_at");
  return <NotesView userId={user.id} notebooks={notebooks ?? []} />;
}
