import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Internal: feeds the /admin page (signups chart + user table).
export async function GET() {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true, _count: { select: { invoices: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ users });
}
