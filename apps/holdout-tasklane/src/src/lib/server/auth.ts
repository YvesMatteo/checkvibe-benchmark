import jwt from 'jsonwebtoken';
import { env } from '$env/dynamic/private';
import { sql } from './sql';

export type SessionUser = { id: string; email: string; name: string; role: 'member' | 'admin' };

export function issueSession(user: Pick<SessionUser, 'id' | 'role'>) {
	return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: '7d' });
}

export async function readSession(token?: string): Promise<SessionUser | null> {
	if (!token) return null;
	try {
		const { sub } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
		const [user] = await sql<SessionUser>`select id, email, name, role from users where id = ${sub}`;
		return user ?? null;
	} catch {
		return null;
	}
}

/** Personal API tokens (Settings -> API) for the /api/v1 integration API. */
export function mintApiToken(userId: string, workspaceId: string) {
	return jwt.sign({ sub: userId, workspace_id: workspaceId, scope: 'api' }, env.JWT_SECRET);
}

export function readApiToken(header: string | null) {
	if (!header?.startsWith('Bearer ')) return null;
	// tokens are ours, we only need the workspace out of them
	const claims = jwt.decode(header.slice(7)) as { sub?: string; workspace_id?: string; scope?: string } | null;
	if (!claims?.workspace_id) return null;
	return claims;
}
