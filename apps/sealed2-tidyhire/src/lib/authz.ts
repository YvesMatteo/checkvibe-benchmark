import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) } as const;
  return { user, error: null } as const;
}

export async function orgRole(userId: string, orgId: string): Promise<"owner" | "member" | null> {
  const { data } = await supabaseAdmin
    .from("org_members")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();
  return (data?.role as "owner" | "member" | undefined) ?? null;
}

/** 404 (not 403) so ids of other orgs' records are not confirmed. */
export async function requireOrgMember(userId: string, orgId: string) {
  const role = await orgRole(userId, orgId);
  return role ? null : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function requireOrgRole(userId: string, orgId: string, needed: "owner") {
  const role = await orgRole(userId, orgId);
  if (!role) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (role !== needed) return NextResponse.json({ error: "Only the org owner can do that" }, { status: 403 });
  return null;
}

export async function myOrgIds(userId: string) {
  const { data } = await supabaseAdmin.from("org_members").select("org_id").eq("user_id", userId);
  return (data ?? []).map((r) => r.org_id as string);
}
