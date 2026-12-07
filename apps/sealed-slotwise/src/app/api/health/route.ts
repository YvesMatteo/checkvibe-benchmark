export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, service: 'slotwise', version: process.env.npm_package_version ?? '0.9.2' });
}
