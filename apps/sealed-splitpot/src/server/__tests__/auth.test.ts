import { describe, expect, it, vi } from 'vitest';
import { verify } from 'hono/jwt';

vi.mock('../env', () => ({ env: { jwtSecret: 'test-secret', accessTokenTtl: 900 } }));

describe('signAccessToken', () => {
  it('signs a token the middleware can verify', async () => {
    const { signAccessToken } = await import('../middleware/auth');
    const token = await signAccessToken({ id: 7, email: 'a@b.c', isAdmin: false });
    const payload = await verify(token, 'test-secret', 'HS256');
    expect(payload.sub).toBe(7);
    expect(payload.role).toBe('user');
  });
});
