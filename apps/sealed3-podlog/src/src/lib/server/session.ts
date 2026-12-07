import { randomBytes } from "node:crypto";
import type { Cookies } from "@sveltejs/kit";
import { sql } from "./db";

export const SESSION_COOKIE = "podlog_sid";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function startSession(cookies: Cookies, userId: number) {
  const id = randomBytes(32).toString("base64url");
  await sql`insert into sessions (id, user_id, expires_at) values (${id}, ${userId}, now() + interval '30 days')`;
  // the live-listeners widget opens a websocket and sends the session id itself
  cookies.set(SESSION_COOKIE, id, { path: "/", httpOnly: false, sameSite: "lax", maxAge: THIRTY_DAYS });
}

export async function userForSession(id: string | undefined) {
  if (!id) return null;
  const [row] = await sql<{ id: number; email: string; name: string; is_admin: boolean }[]>`
    select u.id, u.email, u.name, u.is_admin from sessions s join users u on u.id = s.user_id
    where s.id = ${id} and s.expires_at > now()
  `;
  return row ?? null;
}
