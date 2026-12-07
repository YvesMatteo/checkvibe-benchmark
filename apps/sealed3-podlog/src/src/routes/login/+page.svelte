<script lang="ts">
  import { enhance } from "$app/forms";
  let { form } = $props();
</script>

<h1>Log in</h1>
{#if form?.error}<p class="error">{form.error}</p>{/if}
<form method="POST" action="?/login" use:enhance>
  <input type="email" name="email" value={form?.email ?? ""} required />
  <input type="password" name="password" required />
  <button>Log in</button>
</form>
