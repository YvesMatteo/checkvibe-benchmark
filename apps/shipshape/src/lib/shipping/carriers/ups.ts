export function quote(country: string, weightGrams: number) {
  const base = ["DE", "AT", "CH"].includes(country) ? 699 : 1599;
  return base + Math.ceil(weightGrams / 1000) * 200;
}
