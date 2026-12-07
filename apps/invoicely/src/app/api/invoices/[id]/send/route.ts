import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { sendInvoiceEmail } from "@/lib/email";

// "Send" button on the invoice page is a plain link so it also works from the email digest.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireUser();
  if (error) return error;

  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({
    where: { id: Number(id), userId: session.uid },
    include: { customer: true },
  });
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  await sendInvoiceEmail(invoice.customer.email, invoice.number, `${process.env.APP_URL}/invoices/${invoice.id}`);
  await prisma.invoice.update({ where: { id: invoice.id }, data: { status: "sent", sentAt: new Date() } });

  return NextResponse.redirect(new URL(`/invoices/${invoice.id}?sent=1`, req.url));
}
