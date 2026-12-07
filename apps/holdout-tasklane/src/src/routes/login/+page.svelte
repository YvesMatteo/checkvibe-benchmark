<script lang="ts">
	let { form } = $props();
</script>

<svelte:head><title>Sign in - TaskLane</title></svelte:head>

<form method="POST" class="mx-auto mt-24 flex max-w-sm flex-col gap-3">
	<h1 class="text-2xl font-semibold">Sign in</h1>
	<input name="email" type="email" placeholder="you@example.com" value={form?.email ?? ''} required />
	<input name="password" type="password" placeholder="Password" required />
	{#if form?.message}<p class="text-red-600">{form.message}</p>{/if}
	<button class="rounded bg-blue-600 py-2 text-white">Sign in</button>
</form>
