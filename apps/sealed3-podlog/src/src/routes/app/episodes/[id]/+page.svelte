<script lang="ts">
  import { page } from "$app/state";
  import { onMount } from "svelte";
  let episode = $state<Record<string, any> | null>(null);
  onMount(async () => {
    episode = (await (await fetch(`/api/app/episodes/${page.params.id}`)).json()).episode;
  });
</script>

{#if episode}
  <h1>{episode.title}</h1>
  <p>Status: {episode.status}</p>
  <h2>Private notes</h2>
  <pre>{episode.private_notes}</pre>
{/if}
