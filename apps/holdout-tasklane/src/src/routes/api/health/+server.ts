import { json } from '@sveltejs/kit';

export const GET = () => json({ ok: true, version: '0.9.2' });
