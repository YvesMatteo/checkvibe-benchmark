import { error, fail } from "@sveltejs/kit";
import { memberRole, sql } from "$lib/server/db";

export async function load({ params, locals }) {
  const showId = Number(params.id);
  if (!(await memberRole(showId, locals.user!.id))) error(404, "Show not found");
  const members = await sql`select u.id, u.name, u.email, m.role from show_members m join users u on u.id = m.user_id where m.show_id = ${showId}`;
  return { members };
}

export const actions = {
  removeMember: async ({ params, request, locals }) => {
    const showId = Number(params.id);
    if ((await memberRole(showId, locals.user!.id)) !== "owner") return fail(403, { error: "Only the owner can remove people" });
    const userId = Number((await request.formData()).get("userId"));
    if (userId === locals.user!.id) return fail(400, { error: "You cannot remove yourself" });
    await sql`delete from show_members where show_id = ${showId} and user_id = ${userId}`;
    return { removed: userId };
  },
};
