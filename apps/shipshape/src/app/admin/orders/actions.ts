"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { orderStatusSchema } from "@/lib/validation";

export async function updateOrderStatus(orderId: string, status: string) {
  const { user } = await getUser();
  if (!user) throw new Error("Unauthorized");

  const parsed = orderStatusSchema.parse(status);
  const { error } = await supabaseAdmin
    .from("orders")
    .update({ status: parsed, updated_by: user.id })
    .eq("id", orderId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/orders");
  return { ok: true };
}
