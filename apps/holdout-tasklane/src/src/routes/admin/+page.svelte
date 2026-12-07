<script lang="ts">
	let { data } = $props();
</script>

<main class="px-6 py-8">
	<h1 class="text-2xl font-semibold">Admin</h1>
	<h2 class="mt-6 font-medium">Workspaces ({data.workspaces.length})</h2>
	<table>
		{#each data.workspaces as w}
			<tr><td>{w.name}</td><td>{w.owner_email}</td><td>{w.plan}</td><td>{w.stripe_customer_id}</td><td>{w.members}</td></tr>
		{/each}
	</table>
	<h2 class="mt-6 font-medium">Latest signups</h2>
	<table>
		{#each data.signups as u}
			<tr><td>{u.email}</td><td>{u.name}</td><td>{u.last_login_ip}</td><td>{u.created_at}</td></tr>
		{/each}
	</table>
</main>
