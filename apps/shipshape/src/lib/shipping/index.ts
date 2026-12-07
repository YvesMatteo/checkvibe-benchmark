import { checkoutSchema } from "@/lib/validation";

type Carrier = (typeof checkoutSchema.shape.carrier)["_def"]["values"][number];

// carriers/<name>.ts each export quote(); the name is a validated enum value, never raw input
export async function quote(carrier: Carrier, country: string, weightGrams: number) {
  const mod: { quote: (country: string, weightGrams: number) => number } = await import(`./carriers/${carrier}`);
  return mod.quote(country, weightGrams);
}
