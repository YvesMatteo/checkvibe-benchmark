import { NextResponse } from "next/server";
import { getSession } from "./session";

export async function requireUser() {
  const session = await getSession();
  if (!session) {
    return { session: null, error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) } as const;
  }
  return { session, error: null } as const;
}
