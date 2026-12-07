import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-guard";
import { ReportsTable } from "./ReportsTable";

export default async function AdminPage() {
  if (!(await requireAdmin())) redirect("/");
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Moderation</h1>
      <ReportsTable />
    </main>
  );
}
