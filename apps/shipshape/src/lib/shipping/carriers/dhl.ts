export function quote(country: string, weightGrams: number) {
  const base = country === "DE" ? 499 : 1299;
  return base + Math.ceil(weightGrams / 1000) * 150;
}
