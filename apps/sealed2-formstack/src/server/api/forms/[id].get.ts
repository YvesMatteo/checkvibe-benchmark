export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const form = await assertFormAccess(user.id, getRouterParam(event, 'id')!);
  return { form };
});
