<script lang="ts">
	import { page } from '$app/state';
	let { data } = $props();
	let q = $state('');
	let results = $state<{ id: number; title: string; status: string; votes: number }[] | null>(null);

	async function search() {
		const res = await fetch(`/api/public/roadmap/${page.params.slug}/search?q=${encodeURIComponent(q)}`);
		results = (await res.json()).results ?? [];
	}
</script>

<svelte:head><title>{data.workspace.name} roadmap</title></svelte:head>

<main class="mx-auto max-w-3xl px-6 py-12">
	<h1 class="text-3xl font-semibold">{data.workspace.name} roadmap</h1>
	<form onsubmit={(e) => { e.preventDefault(); search(); }} class="mt-6">
		<input bind:value={q} placeholder="Search the roadmap" />
	</form>
	<ul class="mt-6">
		{#each results ?? data.tasks as t}
			<li>{t.title} <span class="text-neutral-500">{t.status} · {t.votes} votes</span></li>
		{/each}
	</ul>
</main>
