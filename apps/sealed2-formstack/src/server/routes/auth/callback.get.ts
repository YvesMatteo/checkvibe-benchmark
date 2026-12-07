// Magic-link landing: /auth/callback?next=/forms/fm_xxx
function safePath(next: unknown) {
  const s = String(next ?? '');
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/dashboard';
}

export default defineEventHandler((event) => sendRedirect(event, safePath(getQuery(event).next), 302));
