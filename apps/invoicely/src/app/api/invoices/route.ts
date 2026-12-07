import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const { session, error } = await requireUser();
  if (error) return error;

  const invoices = await prisma.invoice.findMany({
    where: { userId: session.uid },
    include: { customer: { select: { name: true } } },
    orderBy: { id: "desc" },
  });
  return NextResponse.json({ invoices });
}
