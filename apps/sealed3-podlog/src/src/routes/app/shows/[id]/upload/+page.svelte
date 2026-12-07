<script lang="ts">
  import { uploadEpisodeAudio } from "$lib/upload";
  let { data } = $props();
  let progress = $state(0);
  let fileName = $state("");

  async function pick(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    await uploadEpisodeAudio(data.showId, file, (p) => (progress = p));
    fileName = file.name;
  }
</script>

<h1>New episode</h1>
<input type="file" accept="audio/*" onchange={pick} />
<progress max="100" value={progress}></progress>
<form method="POST" action="?/register">
  <input type="hidden" name="fileName" value={fileName} />
  <input name="title" placeholder="Episode title" required />
  <button disabled={!fileName}>Save episode</button>
</form>
