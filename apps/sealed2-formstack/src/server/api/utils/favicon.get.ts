// Shows the favicon of the "redirect after submit" site next to the URL field.
export default defineEventHandler(async (event) => {
  const url = String(getQuery(event).url ?? '');
  if (!url) throw createError({ statusCode: 400, statusMessage: 'url is required' });
  const res = await $fetch.raw(url, { responseType: 'arrayBuffer', ignoreResponseError: true });
  setResponseHeader(event, 'content-type', res.headers.get('content-type') ?? 'application/octet-stream');
  setResponseHeader(event, 'cache-control', 'public, max-age=86400');
  return Buffer.from(res._data as ArrayBuffer);
});
