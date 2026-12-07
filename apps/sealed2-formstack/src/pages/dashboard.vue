<script setup lang="ts">
const headers = useRequestHeaders(['cookie']);
const { data, error } = await useFetch('/api/forms', { headers });
if (error.value?.statusCode === 401) await navigateTo('/login');
const q = ref('');
const results = ref<{ id: string; title: string }[]>([]);
async function search() {
  results.value = (await $fetch<{ forms: { id: string; title: string }[] }>('/api/forms/search', { query: { q: q.value } })).forms;
}
</script>

<template>
  <main>
    <h1>Your forms</h1>
    <ul>
      <li v-for="f in data?.forms" :key="f.id"><NuxtLink :to="`/forms/${f.id}`">{{ f.title }}</NuxtLink></li>
    </ul>
    <input v-model="q" placeholder="Search forms" @input="search" />
    <ul><li v-for="r in results" :key="r.id">{{ r.title }}</li></ul>
  </main>
</template>
