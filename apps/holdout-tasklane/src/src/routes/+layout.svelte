<script lang="ts">
	let { data, children } = $props();
</script>

<header class="flex items-center gap-6 border-b px-6 py-3">
	<a href="/" class="font-semibold">TaskLane</a>
	{#if data.user}
		<a href="/app">Boards</a>
		<a href="/app/settings">Settings</a>
		{#if data.user.role === 'admin'}<a href="/admin">Admin</a>{/if}
		<a href="/logout?next=/" class="ml-auto">Sign out</a>
	{:else}
		<a href="/developers">API</a>
		<a href="/login" class="ml-auto">Sign in</a>
	{/if}
</header>

{@render children()}
