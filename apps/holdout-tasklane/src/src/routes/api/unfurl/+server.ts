import { error, json } from '@sveltejs/kit';

/** Link previews for URLs pasted into task comments. */
export async function GET({ url }) {
	const target = url.searchParams.get('url');
	if (!target || !/^https?:\/\//i.test(target)) error(400, 'url must be http(s)');

	const res = await fetch(target, { redirect: 'follow', headers: { 'user-agent': 'TaskLaneBot/1.0' } });
	const html = await res.text();
	const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? null;
	const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? null;

	return json(
		{ url: target, status: res.status, title, description, snippet: title || description ? null : html.slice(0, 500) },
		{ headers: { 'cache-control': 'public, max-age=600' } }
	);
}
