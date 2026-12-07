"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin } from "../require-admin";

const priceSchema = z.object({ productId: z.string().uuid(), priceCents: z.number().int().min(100).max(1_000_000) });

export async function setProductPrice(input: { productId: string; priceCents: number }) {
  await requireAdmin();
  const { productId, priceCents } = priceSchema.parse(input);
  const { error } = await supabaseAdmin.from("products").update({ price_cents: priceCents }).eq("id", productId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  return { ok: true };
}
