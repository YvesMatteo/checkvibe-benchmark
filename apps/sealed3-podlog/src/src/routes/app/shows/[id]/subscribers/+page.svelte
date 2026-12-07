<script lang="ts">
  import { page } from "$app/state";
  import { onMount } from "svelte";
  let subscribers = $state<{ id: number; email: string; created_at: string }[]>([]);
  onMount(async () => {
    subscribers = (await (await fetch(`/api/shows/${page.params.id}/subscribers`)).json()).subscribers;
  });
</script>

<h1>Private feed subscribers</h1>
<table>
  {#each subscribers as s}<tr><td>{s.email}</td><td>{new Date(s.created_at).toLocaleDateString()}</td></tr>{/each}
</table>
