<script lang="ts">
  let { data } = $props();
  const highlight = (title: string, q: string) =>
    q ? title.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), (m) => `<mark>${m}</mark>`) : title;
</script>

<form><input name="q" value={data.q} /><button>Search</button></form>
{#if data.q}
  <p>{@html `${data.results.length} results for <b>${data.q}</b>`}</p>
{/if}
<ul>
  {#each data.results as ep}
    <li><a href="/s/{ep.show_slug}/{ep.slug}">{@html highlight(ep.title, data.q)}</a></li>
  {/each}
</ul>
