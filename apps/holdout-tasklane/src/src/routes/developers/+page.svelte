<svelte:head><title>Integration API - TaskLane</title></svelte:head>

<main class="mx-auto max-w-2xl px-6 py-16">
	<h1 class="text-3xl font-semibold">Integration API</h1>
	<p class="mt-4">Create a token in Settings, then send it as a bearer token.</p>
	<pre class="mt-4 rounded bg-neutral-100 p-4 text-sm">curl https://tasklane.app/api/v1/tasks \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfZXhhbXBsZSIsIndvcmtzcGFjZV9pZCI6IjAwMDAwMDAwLTAwMDAtMDAwMC0wMDAwLTAwMDAwMDAwMDAwMCIsInNjb3BlIjoiYXBpIn0.EXAMPLE-SIGNATURE-DO-NOT-USE"</pre>
	<p class="mt-4 text-sm text-neutral-500">The token above is an example and does not belong to any workspace.</p>
</main>
