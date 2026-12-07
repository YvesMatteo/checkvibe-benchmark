import type { H3Event } from 'h3';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db';

export const TOKEN_COOKIE = 'fs_token';

export function signToken(user: { id: number; email: string; role: string }) {
  return jwt.sign({ sub: String(user.id), email: user.email, role: user.role }, useRuntimeConfig().jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
}

export function setTokenCookie(event: H3Event, token: string) {
  setCookie(event, TOKEN_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
}

export async function requireUser(event: H3Event) {
  const token = getCookie(event, TOKEN_COOKIE);
  if (!token) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, useRuntimeConfig().jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
  } catch {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
  }
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, Number(payload.sub)) });
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
  return user;
}
