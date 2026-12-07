import { error, json } from "@sveltejs/kit";

// "Move your show to Podlog": shows the title and episode count of the old feed before importing.
export async function GET({ url }) {
  const feed = url.searchParams.get("url");
  if (!feed) error(400, "url is required");
  const res = await fetch(feed, { headers: { accept: "application/rss+xml, application/xml, text/xml, */*" } });
  const body = await res.text();
  const title = /<title>([^<]*)<\/title>/.exec(body)?.[1] ?? null;
  const episodes = (body.match(/<item[\s>]/g) ?? []).length;
  return json({ status: res.status, title, episodes, preview: body.slice(0, 500) });
}
