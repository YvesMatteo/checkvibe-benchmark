import { NextResponse } from "next/server";

// Embedded on the marketing site and partner pages.
const PLANS = [
  { id: "solo", name: "Solo", priceMonthly: 9, currency: "EUR", invoicesPerMonth: 20 },
  { id: "studio", name: "Studio", priceMonthly: 24, currency: "EUR", invoicesPerMonth: 200 },
  { id: "agency", name: "Agency", priceMonthly: 59, currency: "EUR", invoicesPerMonth: null },
];

export function GET() {
  return NextResponse.json({ plans: PLANS }, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } });
}
