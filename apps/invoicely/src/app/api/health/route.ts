import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ status: "ok", version: process.env.npm_package_version ?? "1.8.3", uptime: Math.round(process.uptime()) });
}
