/** Resolve a ?next= value against our own origin and drop it if it leaves the site. */
export function safeNext(next: string | null, origin: string, fallback = '/app') {
	if (!next) return fallback;
	try {
		const target = new URL(next, origin);
		return target.origin === origin ? target.pathname + target.search : fallback;
	} catch {
		return fallback;
	}
}
