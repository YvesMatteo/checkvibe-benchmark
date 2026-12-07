<script lang="ts">
	import DOMPurify from 'isomorphic-dompurify';
	import { marked } from 'marked';

	let { markdown = '' }: { markdown?: string } = $props();
	const html = $derived(DOMPurify.sanitize(marked.parse(markdown, { async: false }) as string, { USE_PROFILES: { html: true } }));
</script>

<div class="prose prose-sm">{@html html}</div>
