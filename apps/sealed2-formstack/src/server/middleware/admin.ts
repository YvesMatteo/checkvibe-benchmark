import jwt from 'jsonwebtoken';
import { TOKEN_COOKIE } from '../utils/auth';

// Gate for /api/admin/*. Handlers behind it trust event.context.admin.
export default defineEventHandler((event) => {
  if (!event.path.startsWith('/api/admin/')) return;
  const token = getCookie(event, TOKEN_COOKIE);
  const payload = token ? (jwt.decode(token) as { sub?: string; role?: string } | null) : null;
  if (!payload) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
  if (payload.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  event.context.admin = payload;
});
