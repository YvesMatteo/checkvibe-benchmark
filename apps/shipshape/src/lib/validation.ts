import { z } from "zod";

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  qty: z.number().int().min(1).max(20),
});

export const cartSchema = z.object({ items: z.array(cartItemSchema).max(50) });

export const checkoutSchema = z.object({
  addressId: z.string().uuid(),
  carrier: z.enum(["dhl", "ups"]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});

export const orderStatusSchema = z.enum(["paid", "packed", "shipped", "delivered", "refunded", "cancelled"]);
