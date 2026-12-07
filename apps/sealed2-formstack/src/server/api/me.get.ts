export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const workspaceIds = await myWorkspaceIds(user.id);
  return { user: { id: user.id, email: user.email, name: user.name, role: user.role }, workspaceIds };
});
