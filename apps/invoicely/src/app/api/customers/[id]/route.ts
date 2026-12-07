import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Used by the invoice editor + the Chrome extension to prefill billing details.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({ where: { id: Number(id) } });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  return NextResponse.json({ customer });
}
