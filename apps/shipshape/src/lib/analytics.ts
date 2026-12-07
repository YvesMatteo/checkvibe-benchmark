// PostHog "project API key": ingest-only and meant to be shipped to browsers.
// PostHog's docs call it the api secret in the capture endpoint, hence the name.
const apiSecret = "phc_shipshape_web_prod";

export function track(event: string, properties: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  navigator.sendBeacon("/ingest/capture/", JSON.stringify({ api_key: apiSecret, event, properties, distinct_id: "anon" }));
}
