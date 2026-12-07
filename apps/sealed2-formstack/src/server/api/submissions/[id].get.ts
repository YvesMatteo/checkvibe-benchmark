export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const submission = await assertSubmissionAccess(user.id, Number(getRouterParam(event, 'id')));
  return { submission };
});
