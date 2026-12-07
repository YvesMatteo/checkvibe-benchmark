import { json } from "@sveltejs/kit";
import { sql } from "$lib/server/db";

// Support dashboard: who signed up, which shows they run.
export async function GET({ locals, url }) {
  if (!locals.user) return json({ error: "Not signed in" }, { status: 401 });
  const q = url.searchParams.get("q") ?? "";
  const users = await sql`
    select u.id, u.email, u.name, u.is_admin, u.created_at, count(m.show_id)::int as shows
    from users u left join show_members m on m.user_id = u.id
    where u.email ilike ${"%" + q + "%"}
    group by u.id order by u.created_at desc limit 200
  `;
  return json({ users });
}
