import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const { session, error } = await requireUser();
  if (error) return error;
  const customers = await prisma.customer.findMany({ where: { userId: session.uid }, orderBy: { name: "asc" } });
  return NextResponse.json({ customers });
}

export async function POST(req: Request) {
  const { session, error } = await requireUser();
  if (error) return error;
  const body = await req.json();
  const customer = await prisma.customer.create({
    data: { userId: session.uid, name: String(body.name), email: String(body.email), address: body.address ?? null, vatId: body.vatId ?? null },
  });
  return NextResponse.json({ customer }, { status: 201 });
}
