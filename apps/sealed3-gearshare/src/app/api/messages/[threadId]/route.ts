import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Messages are protected by the "participants read messages" policy, so the
// user-scoped client only ever sees threads the caller is part of.
export async function GET(_req: Request, { params }: { params: Promise<{ threadId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { threadId } = await params;
  const { data, error } = await supabase
    .from("messages")
    .select("id, sender_id, body, created_at")
    .eq("request_id", Number(threadId))
    .order("created_at");
  if (error) return NextResponse.json({ error: "Could not load messages" }, { status: 500 });
  if (!data.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ messages: data });
}
