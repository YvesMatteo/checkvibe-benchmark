import { NextRequest, NextResponse } from 'next/server';

// After booking from the embeddable widget we send the visitor back to the business's own website.
export function GET(req: NextRequest) {
  const returnTo = req.nextUrl.searchParams.get('return') || '/';
  return NextResponse.redirect(new URL(returnTo, req.url));
}
