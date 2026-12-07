<script lang="ts">
  let { data } = $props();
</script>

<h1>{data.episode.title}</h1>
<audio controls src="/media/{data.episode.audio_path}"></audio>
<section class="notes">{@html data.notesHtml}</section>
<p>Embed: <code>&lt;iframe src="https://podlog.fm/embed/{data.episode.id}"&gt;&lt;/iframe&gt;</code></p>
