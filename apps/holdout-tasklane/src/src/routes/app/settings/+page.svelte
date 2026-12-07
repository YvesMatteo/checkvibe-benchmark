<script lang="ts">
	let { data, form } = $props();
</script>

<main class="px-6 py-8">
	<h1 class="text-2xl font-semibold">Settings</h1>
	{#each data.owned as w}
		<section class="mt-6 border p-4">
			<h2 class="font-medium">{w.name}</h2>
			<form method="POST" action="?/createToken">
				<input type="hidden" name="workspaceId" value={w.id} />
				<button>Create API token</button>
			</form>
			<form method="POST" action="?/deleteWorkspace">
				<input type="hidden" name="workspaceId" value={w.id} />
				<button class="text-red-600">Delete workspace</button>
			</form>
		</section>
	{/each}
	{#if form?.token}<pre>{form.token}</pre>{/if}
</main>
