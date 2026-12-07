<script lang="ts">
  import { onMount } from "svelte";
  let shows = $state<{ id: number; title: string; role: string }[]>([]);
  let episodes = $state<{ id: number; title: string; status: string }[]>([]);
  let importUrl = $state("");
  let preview = $state<{ title: string | null; episodes: number } | null>(null);

  onMount(async () => {
    shows = (await (await fetch("/api/app/shows")).json()).shows;
    if (shows[0]) episodes = (await (await fetch(`/api/app/shows/${shows[0].id}`)).json()).episodes;
  });
</script>

<h1>Your shows</h1>
{#each shows as show}
  <h2>{show.title} <small>{show.role}</small></h2>
  <a href="/app/shows/{show.id}/upload">New episode</a> · <a href="/app/shows/{show.id}/team">Team</a>
{/each}
<ul>{#each episodes as ep}<li><a href="/app/episodes/{ep.id}">{ep.title}</a> ({ep.status})</li>{/each}</ul>

<h2>Move your show to Podlog</h2>
<input bind:value={importUrl} placeholder="https://feeds.example.com/your-show.xml" />
<button onclick={async () => (preview = await (await fetch(`/api/app/feed-preview?url=${encodeURIComponent(importUrl)}`)).json())}>Preview</button>
{#if preview}<p>{preview.title}: {preview.episodes} episodes</p>{/if}
