import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendInvoiceEmail(to: string, number: string, link: string) {
  await resend.emails.send({
    from: "Invoicely <billing@example.com>",
    to,
    subject: `Invoice ${number}`,
    html: `<p>You have a new invoice.</p><p><a href="${link}">View invoice ${number}</a></p>`,
  });
}
