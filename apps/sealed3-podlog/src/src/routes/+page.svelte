<script lang="ts">
  let { data } = $props();
</script>

<h1>Host your podcast without the hassle</h1>
<form action="/search"><input name="q" placeholder="Find an episode" /><button>Search</button></form>
<ul>
  {#each data.shows as show}
    <li><a href="/s/{show.slug}">{show.title}</a> <span>{show.description}</span></li>
  {/each}
</ul>
<a href="/login">Log in</a>
