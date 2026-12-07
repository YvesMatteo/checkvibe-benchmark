import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY ?? "__BENCH_SECRET_RESEND__");

export async function sendBorrowRequestEmail(to: string, toolTitle: string, borrowerName: string) {
  return resend.emails.send({
    from: "GearShare <hello@example.com>",
    to,
    subject: `${borrowerName} wants to borrow your ${toolTitle}`,
    text: `Open GearShare to accept or decline: https://gearshare.app/requests`,
  });
}
