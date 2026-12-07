import pg from 'pg';
import { env } from '$env/dynamic/private';

export const pool = new pg.Pool({
	connectionString: env.DATABASE_URL,
	max: 10,
	ssl: env.PGSSL === 'off' ? false : { rejectUnauthorized: false }
});

/**
 * sql`select * from tasks where id = ${id}`
 * Every ${} becomes a $n bind parameter, nothing is concatenated into the text.
 */
export async function sql<T = Record<string, any>>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T[]> {
	const text = strings.reduce((acc, part, i) => acc + part + (i < values.length ? `$${i + 1}` : ''), '');
	const { rows } = await pool.query(text, values);
	return rows as T[];
}
