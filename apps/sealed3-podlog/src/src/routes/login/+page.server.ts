import { fail, redirect } from "@sveltejs/kit";
import bcrypt from "bcryptjs";
import { sql } from "$lib/server/db";
import { startSession } from "$lib/server/session";

export const actions = {
  login: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    const [user] = await sql<{ id: number; password_hash: string }[]>`select id, password_hash from users where email = ${email}`;
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return fail(400, { email, error: "Wrong email or password" });
    }
    await startSession(cookies, user.id);
    const to = url.searchParams.get("redirectTo") ?? "/app";
    redirect(303, to.startsWith("/") && !to.startsWith("//") && !to.includes("\\") ? to : "/app");
  },
};
